/**
 * BloodConnect Database Configuration & ODM Layer
 * Dual-engine:
 *  - MongoDB Atlas (official `mongodb` driver) when MONGO_URI is set in backend/.env
 *  - Local JSON-file datastore when MONGO_URI is empty (or USE_JSON_DB=true) - used by tests and offline environments
 * Models expose the same async API in both modes, so controllers do not change.
 */

const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, '../../data/bloodconnect_db.json');

// Ensure data directory exists
const dataDir = path.dirname(DB_FILE);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// MongoDB (Atlas) state - null means JSON-file mode
let mongoClient = null;
let mongoDb = null;
const isMongo = () => !!mongoDb;

// JSON-mode matcher used $regex case-insensitively by default; keep that in MongoDB too
function normalizeQuery(q) {
  if (Array.isArray(q)) return q.map(normalizeQuery);
  if (q && typeof q === 'object' && !(q instanceof Date) && !(q instanceof RegExp)) {
    const out = {};
    for (const [k, v] of Object.entries(q)) out[k] = normalizeQuery(v);
    if ('$regex' in out && !('$options' in out)) out.$options = 'i';
    return out;
  }
  return q;
}

// In-memory collections registry
const collections = {
  users: [],
  donorprofiles: [],
  bloodrequests: [],
  donationrecords: [],
  hospitals: [],
  bloodinventories: [],
  campaigns: [],
  conversations: [],
  messages: [],
  notifications: [],
  rewardtransactions: [],
  verificationrecords: [],
  auditlogs: [],
  newsletters: [],
  otpchallenges: []
};

// Load saved data if exists
function loadFromDisk() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      Object.assign(collections, parsed);
    }
  } catch (err) {
    console.warn('[DB] Could not load persisted data file, starting fresh in-memory:', err.message);
  }
}

function saveToDisk() {
  if (isMongo()) return;
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(collections, null, 2), 'utf8');
  } catch (err) {
    console.warn('[DB] Failed to persist data to disk:', err.message);
  }
}

// Haversine distance calculator in kilometers
function calculateHaversineKm(lon1, lat1, lon2, lat2) {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Minimal MongoDB-like Model builder with constraint enforcement
function getCollectionKey(modelName) {
  const lower = modelName.toLowerCase();
  if (lower.endsWith('s')) return lower;
  if (/[^aeiou]y$/.test(lower)) return lower.slice(0, -1) + 'ies';
  return lower + 's';
}

function extractNamePrefix(doc = {}, modelName = 'User') {
  const raw =
    doc.name ||
    doc.patientName ||
    doc.donorName ||
    doc.entityName ||
    doc.hospitalName ||
    doc.performedByName ||
    doc.requesterName ||
    doc.destination ||
    modelName;
  const firstWord = String(raw || '').trim().split(/\s+/)[0] || '';
  const letters = firstWord.replace(/[^a-zA-Z]/g, '');
  const base = letters || 'User';
  return base.charAt(0).toUpperCase() + base.slice(1).toLowerCase();
}

async function generateNextBloodId(colKey, doc = {}, modelName = 'User') {
  const firstName = extractNamePrefix(doc, modelName);
  const baseId = `blood2026${firstName}`;
  let existingIds = [];
  if (isMongo()) {
    const docs = await mongoDb.collection(colKey).find({}, { projection: { _id: 1, id: 1 } }).toArray();
    existingIds = docs.map((d) => String(d._id || d.id || ''));
  } else {
    existingIds = (collections[colKey] || []).map((d) => String(d._id || d.id || ''));
  }

  const existingSet = new Set(existingIds);
  if (!existingSet.has(baseId)) {
    return baseId;
  }

  let suffix = 2;
  while (existingSet.has(`${baseId}${suffix}`)) {
    suffix += 1;
  }
  return `${baseId}${suffix}`;
}

function createModel(modelName, schemaDef = {}) {
  const colKey = getCollectionKey(modelName);
  if (!collections[colKey]) {
    collections[colKey] = [];
  }

  const uniqueFields = Object.entries(schemaDef)
    .filter(([_, def]) => def && def.unique)
    .map(([key]) => key);

  class Model {
    constructor(doc = {}) {
      Object.assign(this, doc);
      if (!this._id && !this.id) {
        const prefix = extractNamePrefix(doc, modelName);
        this._id = `blood2026${prefix}${Date.now().toString().slice(-4)}`;
        this.id = this._id;
      } else if (!this._id && this.id) {
        this._id = this.id;
      } else if (this._id && !this.id) {
        this.id = this._id;
      }
      if (!this.createdAt) this.createdAt = new Date().toISOString();
      if (!this.updatedAt) this.updatedAt = new Date().toISOString();
    }

    async save() {
      this.updatedAt = new Date().toISOString();
      if (isMongo()) {
        await mongoDb.collection(colKey).replaceOne({ _id: this._id }, { ...this }, { upsert: true });
        return this;
      }
      const list = collections[colKey];

      // Enforce schema unique constraints in JSON-file mode
      if (uniqueFields.length > 0) {
        for (const field of uniqueFields) {
          const val = this[field];
          if (val !== undefined && val !== null) {
            const conflict = list.find(item => {
              if (item._id === this._id || item.id === this._id) return false;
              const otherVal = item[field];
              if (typeof val === 'string' && typeof otherVal === 'string') {
                return val.toLowerCase() === otherVal.toLowerCase();
              }
              return val === otherVal;
            });
            if (conflict) {
              const err = new Error(`E11000 duplicate key error: ${field} '${val}' already exists.`);
              err.code = 11000;
              err.keyPattern = { [field]: 1 };
              err.keyValue = { [field]: val };
              throw err;
            }
          }
        }
      }

      const idx = list.findIndex(item => (item._id === this._id || item.id === this._id));
      if (idx >= 0) {
        list[idx] = { ...this };
      } else {
        list.push({ ...this });
      }
      saveToDisk();
      return this;
    }

    static async find(query = {}) {
      if (isMongo()) {
        const docs = await mongoDb.collection(colKey).find(normalizeQuery(query)).toArray();
        return docs.map(d => new Model(d));
      }
      const list = collections[colKey] || [];
      return list.filter(item => matchQuery(item, query)).map(item => new Model(item));
    }

    static async findOne(query = {}) {
      if (isMongo()) {
        const d = await mongoDb.collection(colKey).findOne(normalizeQuery(query));
        return d ? new Model(d) : null;
      }
      const list = collections[colKey] || [];
      const found = list.find(item => matchQuery(item, query));
      return found ? new Model(found) : null;
    }

    static async findById(id) {
      if (!id) return null;
      return this.findOne({ _id: id });
    }

    static async findByIdAndUpdate(id, update = {}, options = { new: true }) {
      if (isMongo()) {
        const { _id, id: _ignored, ...fields } = update;
        const hasOps = Object.keys(fields).some(k => k.startsWith('$'));
        const stamp = { updatedAt: new Date().toISOString() };
        const mongoUpdate = hasOps
          ? { ...fields, $set: { ...(fields.$set || {}), ...stamp } }
          : { $set: { ...fields, ...stamp } };
        const res = await mongoDb.collection(colKey).findOneAndUpdate(
          { _id: id }, mongoUpdate, { returnDocument: 'after' }
        );
        const doc = res && res.value !== undefined ? res.value : res;
        return doc ? new Model(doc) : null;
      }
      const list = collections[colKey] || [];
      const idx = list.findIndex(item => item._id === id || item.id === id);
      if (idx === -1) return null;

      const current = list[idx];
      const updatedData = { ...current, ...update, updatedAt: new Date().toISOString() };

      // Check unique constraints for update in JSON mode
      if (uniqueFields.length > 0) {
        for (const field of uniqueFields) {
          const val = updatedData[field];
          if (val !== undefined && val !== null) {
            const conflict = list.find(item => {
              if (item._id === id || item.id === id) return false;
              const otherVal = item[field];
              if (typeof val === 'string' && typeof otherVal === 'string') {
                return val.toLowerCase() === otherVal.toLowerCase();
              }
              return val === otherVal;
            });
            if (conflict) {
              const err = new Error(`E11000 duplicate key error: ${field} '${val}' already exists.`);
              err.code = 11000;
              throw err;
            }
          }
        }
      }

      list[idx] = updatedData;
      saveToDisk();
      return new Model(updatedData);
    }

    static async findByIdAndDelete(id) {
      if (isMongo()) {
        const d = await mongoDb.collection(colKey).findOneAndDelete({ _id: id });
        const doc = d && d.value !== undefined ? d.value : d;
        return doc ? new Model(doc) : null;
      }
      const list = collections[colKey] || [];
      const idx = list.findIndex(item => item._id === id || item.id === id);
      if (idx === -1) return null;
      const removed = list.splice(idx, 1)[0];
      saveToDisk();
      return new Model(removed);
    }

    static async deleteOne(query = {}) {
      if (isMongo()) {
        const r = await mongoDb.collection(colKey).deleteOne(normalizeQuery(query));
        return { deletedCount: r.deletedCount };
      }
      const list = collections[colKey] || [];
      const idx = list.findIndex(item => matchQuery(item, query));
      if (idx === -1) return { deletedCount: 0 };
      list.splice(idx, 1);
      saveToDisk();
      return { deletedCount: 1 };
    }

    static async deleteMany(query = {}) {
      if (isMongo()) {
        const r = await mongoDb.collection(colKey).deleteMany(normalizeQuery(query));
        return { deletedCount: r.deletedCount };
      }
      const list = collections[colKey] || [];
      const before = list.length;
      collections[colKey] = list.filter(item => !matchQuery(item, query));
      saveToDisk();
      return { deletedCount: before - collections[colKey].length };
    }

    static async countDocuments(query = {}) {
      if (isMongo()) return mongoDb.collection(colKey).countDocuments(normalizeQuery(query));
      const docs = await this.find(query);
      return docs.length;
    }

    static async create(data = {}) {
      const payload = { ...data };
      if (!payload._id && !payload.id) {
        const nextId = await generateNextBloodId(colKey, payload, modelName);
        payload._id = nextId;
        payload.id = nextId;
      }
      const instance = new Model(payload);
      await instance.save();
      return instance;
    }

    static async insertMany(items = []) {
      const results = [];
      for (const item of items) {
        results.push(await this.create(item));
      }
      return results;
    }

    // Geospatial query support for proximity searches
    static async findNear(lng, lat, maxDistanceKm = 100, query = {}) {
      const all = await this.find(query);
      const withDistance = all.map(doc => {
        let docLng = 0, docLat = 0;
        if (doc.location && doc.location.coordinates && doc.location.coordinates.length >= 2) {
          docLng = doc.location.coordinates[0];
          docLat = doc.location.coordinates[1];
        } else if (doc.coordinates) {
          docLng = doc.coordinates[0];
          docLat = doc.coordinates[1];
        }
        const distKm = calculateHaversineKm(lng, lat, docLng, docLat);
        return { doc, distanceKm: Math.round(distKm * 10) / 10 };
      });

      return withDistance
        .filter(item => item.distanceKm <= maxDistanceKm)
        .sort((a, b) => a.distanceKm - b.distanceKm);
    }
  }

  return Model;
}

// Basic query matching engine supporting $in, $ne, $gte, $lte, $regex, $or
function matchQuery(doc, query) {
  if (!query || Object.keys(query).length === 0) return true;

  if (query.$or && Array.isArray(query.$or)) {
    const orMatches = query.$or.some(subQ => matchQuery(doc, subQ));
    if (!orMatches) return false;
  }

  for (const [key, val] of Object.entries(query)) {
    if (key === '$or') continue;

    const docVal = getNestedValue(doc, key);

    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      if ('$in' in val && Array.isArray(val.$in)) {
        if (!val.$in.includes(docVal)) return false;
      }
      if ('$ne' in val) {
        if (docVal === val.$ne) return false;
      }
      if ('$gte' in val) {
        if (docVal < val.$gte) return false;
      }
      if ('$lte' in val) {
        if (docVal > val.$lte) return false;
      }
      if ('$regex' in val) {
        const re = new RegExp(val.$regex, val.$options || 'i');
        if (!re.test(String(docVal || ''))) return false;
      }
    } else {
      if (key === '_id' || key === 'id') {
        const targetId = String(val);
        const currentId = String(doc._id || doc.id);
        if (targetId !== currentId) return false;
      } else if (docVal !== val) {
        return false;
      }
    }
  }
  return true;
}

function getNestedValue(obj, keyPath) {
  if (!obj) return undefined;
  const parts = keyPath.split('.');
  let cur = obj;
  for (const part of parts) {
    if (cur === null || cur === undefined) return undefined;
    cur = cur[part];
  }
  return cur;
}

// Initialize datastore
loadFromDisk();

// Remove every document from every collection (used by seed script or tests)
async function clearAll() {
  if (isMongo()) {
    for (const name of Object.keys(collections)) {
      await mongoDb.collection(name).deleteMany({});
    }
    return;
  }
  for (const k in collections) collections[k] = [];
  saveToDisk();
}

async function connectDB() {
  const uri = (process.env.MONGO_URI || '').trim();
  if (!uri || process.env.USE_JSON_DB === 'true') {
    console.log('[BloodConnect DB] MONGO_URI not set or USE_JSON_DB=true - using local JSON file datastore (backend/data).');
    return 'json-file';
  }
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
    throw new Error('MONGO_URI must start with mongodb:// or mongodb+srv://');
  }
  const { MongoClient } = require('mongodb');
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  try {
    await client.connect();
  } catch (err) {
    // Redact credentials from error details
    const sanitizedMsg = err.message.replace(/\/\/[^:]+:[^@]+@/, '//***:***@');
    throw new Error(
      'Could not connect to MongoDB: ' + sanitizedMsg +
      '\n  Check: (1) username/password in MONGO_URI (special characters must be URL-encoded),' +
      '\n         (2) Atlas > Network Access allows your IP address,' +
      '\n         (3) your internet connection.'
    );
  }
  mongoClient = client;
  mongoDb = client.db(process.env.MONGO_DB_NAME || 'bloodconnect');
  try {
    await mongoDb.collection('users').createIndex({ email: 1 }, { unique: true });
    await mongoDb.collection('bloodrequests').createIndex({ status: 1 });
    await mongoDb.collection('notifications').createIndex({ userId: 1 });
    await mongoDb.collection('otpchallenges').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await mongoDb.collection('otpchallenges').createIndex({ userId: 1, channel: 1 });
  } catch (err) {
    console.warn('[BloodConnect DB] Index creation skipped:', err.message);
  }
  console.log('[BloodConnect DB] Connected to MongoDB database "' + mongoDb.databaseName + '".');
  return 'mongodb';
}

async function closeDB() {
  if (mongoClient) { await mongoClient.close(); mongoClient = null; mongoDb = null; }
}

module.exports = {
  collections,
  createModel,
  calculateHaversineKm,
  saveToDisk,
  connectDB,
  closeDB,
  clearAll,
  isMongo,
  getMongoDb: () => mongoDb
};
