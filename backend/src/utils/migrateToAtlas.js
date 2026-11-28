/**
 * One-time migration: copies everything from the local JSON datastore
 * (backend/data/bloodconnect_db.json) into the MongoDB database set in .env.
 * Safe to re-run: documents are upserted by _id.
 *   npm run migrate
 */
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const fs = require('fs');
const path = require('path');
const { connectDB, closeDB, getMongoDb, isMongo } = require('../config/db');

const FILE = path.join(__dirname, '../../data/bloodconnect_db.json');

(async () => {
  if (!fs.existsSync(FILE)) { console.log('No local data file found, nothing to migrate.'); return; }
  await connectDB();
  if (!isMongo()) {
    console.error('MONGO_URI is empty in backend/.env - add your Atlas connection string first.');
    process.exit(1);
  }
  const db = getMongoDb();
  const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  for (const [name, docs] of Object.entries(data)) {
    if (!Array.isArray(docs) || docs.length === 0) continue;
    const ops = docs.map(d => {
      const _id = d._id || d.id;
      return { replaceOne: { filter: { _id }, replacement: { ...d, _id, id: _id }, upsert: true } };
    });
    await db.collection(name).bulkWrite(ops);
    console.log(`  ${name}: ${docs.length} documents`);
  }
  console.log('Migration complete.');
})().catch(e => { console.error(e.message); process.exit(1); }).finally(closeDB);
