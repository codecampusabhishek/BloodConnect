require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const path = require('path');
const fs = require('fs');
const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { Server } = require('socket.io');

const { connectDB, isMongo } = require('./config/db');
const { User, DonorProfile, BloodRequest } = require('./models');
const rateLimiter = require('./middleware/rateLimiter');
const errorHandler = require('./middleware/errorHandler');
const setupSockets = require('./sockets/socketHandler');

const PORT = process.env.PORT || 5000;
const RAW_CLIENT_URLS = process.env.CLIENT_URL || 'http://localhost:5173';
const ALLOWED_ORIGINS = RAW_CLIENT_URLS.split(',')
  .map((u) => u.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const corsOriginHandler = (origin, callback) => {
  if (!origin) return callback(null, true);
  const normalized = String(origin).trim().replace(/\/+$/, '');
  if (ALLOWED_ORIGINS.includes('*') || ALLOWED_ORIGINS.includes(normalized)) {
    return callback(null, true);
  }
  return callback(new Error(`Origin ${origin} not allowed by CORS`));
};

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: corsOriginHandler, methods: ['GET', 'POST'] } });
app.set('io', io);

app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false }));
app.use(cors({ origin: corsOriginHandler, credentials: true }));
app.use('/api', rateLimiter({ windowMs: 60 * 1000, max: 300 }));
app.use('/api/verification', express.json({ limit: '8mb' }), require('./routes/verificationRoutes'));
app.use(express.json({ limit: '1mb' }));
const authMax = Number(process.env.AUTH_RATE_LIMIT || (process.env.NODE_ENV === 'test' ? 1000 : 100));
app.use('/api/auth', rateLimiter({ windowMs: 60 * 1000, max: authMax, message: 'Too many auth attempts, please wait a minute.' }));

app.get('/api/health', (req, res) => res.json({ success: true, status: 'ok', database: isMongo() ? 'mongodb' : 'json-file', time: new Date().toISOString() }));

// Public, non-sensitive landing-page statistics (the admin stats route is role-protected)
app.get('/api/public/stats', async (req, res, next) => {
  try {
    const [totalDonors, activeSOS, fulfilledRequests] = await Promise.all([
      DonorProfile.countDocuments(),
      BloodRequest.countDocuments({
        isEmergencySOS: true,
        status: { $in: ['Pending', 'Matching', 'Donor_Contacted', 'Accepted'] }
      }),
      BloodRequest.countDocuments({ status: 'Fulfilled' })
    ]);
    res.json({ success: true, stats: { totalDonors, activeSOS, fulfilledRequests } });
  } catch (err) { next(err); }
});

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/donors', require('./routes/donorRoutes'));
app.use('/api/requests', require('./routes/requestRoutes'));
app.use('/api/emergency', require('./routes/emergencyRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'API route not found.' }));

// Serve built client if present
const dist = path.join(__dirname, '../../frontend/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(errorHandler);
setupSockets(io);

async function start() {
  await connectDB();
  if (process.env.AUTO_SEED !== 'false' && (await User.countDocuments()) === 0) {
    console.log('[BloodConnect] Empty database detected, seeding demo data...');
    await require('./utils/seed')();
  }
  server.listen(PORT, () => console.log(`[BloodConnect] API + Socket.IO listening on http://localhost:${PORT}`));
}

if (require.main === module) start().catch(e => { console.error(e); process.exit(1); });
module.exports = { app, server, io };
