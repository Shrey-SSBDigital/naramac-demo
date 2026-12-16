const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { getCollectionModel } = require('./MongoModels');
const { isAllowedNeramacDbName } = require('../config/db');

const DB_FILE = path.join(__dirname, '../data/enterpriseDb.json');
const OPERATIONAL_COLLECTIONS = [
  'farmers',
  'farmerApplications',
  'plantations',
  'pologens',
  'trees',
  'inoculations',
  'harvests',
  'harvestBatches',
  'permits',
  'movements',
  'aggregations',
  'distillations',
  'labTests',
  'finishedProducts',
  'exportBatches',
  'shipmentLots',
  'domesticSales',
  'inventory',
  'auditLogs',
  'mediaFiles'
];

/**
 * Schema validator & persistence engine backed by MongoDB (individual collections)
 * with local JSON file + in-memory fallback when offline.
 */
class EnterpriseStoreModel {
  constructor(initialDataFn) {
    this.initialDataFn = initialDataFn;
    this.memoryDb = null;
    this.mongoSyncQueues = new Map();
    this.load();
  }

  dedupeItems(items) {
    if (!Array.isArray(items)) return [];
    const seen = new Set();
    const out = [];
    for (const item of items) {
      const key = item?.id || item?.serialNumber;
      if (key) {
        if (seen.has(key)) continue;
        seen.add(key);
      }
      out.push(item);
    }
    return out;
  }

  load() {
    if (this.memoryDb) return this.memoryDb;
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        this.memoryDb = JSON.parse(raw);
        return this.memoryDb;
      }
    } catch (err) {
      console.warn('[EnterpriseStoreModel] Read fallback to seed:', err.message);
    }
    this.memoryDb = this.initialDataFn();
    this.save();
    return this.memoryDb;
  }

  assertNeramacDatabaseScope() {
    if (mongoose.connection.readyState !== 1) return true;
    const dbName = mongoose.connection.name;
    if (!isAllowedNeramacDbName(dbName)) {
      const err = new Error(
        `Permission denied: database "${dbName || 'unknown'}" is outside the authorized NERAMAC database scope.`
      );
      err.status = 403;
      throw err;
    }
    return true;
  }

  async syncCollectionToMongoNow(collectionName, items) {
    if (mongoose.connection.readyState !== 1 || !Array.isArray(items)) return;
    this.assertNeramacDatabaseScope();
    const deduped = this.dedupeItems(items);
    const prevQueue = this.mongoSyncQueues.get(collectionName) || Promise.resolve();
    const nextQueue = prevQueue
      .then(async () => {
        const Model = getCollectionModel(collectionName);
        await Model.deleteMany({});
        if (deduped.length > 0) {
          const docs = deduped.map(({ _id, ...rest }) => rest);
          await Model.insertMany(docs, { ordered: false });
        }
      })
      .catch(err => {
        console.warn(`[EnterpriseStoreModel] Mongo sync error (${collectionName}):`, err.message);
      });
    this.mongoSyncQueues.set(collectionName, nextQueue);
    return nextQueue;
  }

  syncCollectionToMongo(collectionName, items) {
    this.syncCollectionToMongoNow(collectionName, items);
  }

  save(changedCollections = null) {
    try {
      const dir = path.dirname(DB_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(this.memoryDb, null, 2), 'utf8');
    } catch (err) {
      console.warn('[EnterpriseStoreModel] File persist skipped (in-memory active):', err.message);
    }

    if (mongoose.connection.readyState === 1 && this.memoryDb) {
      const keys = changedCollections || Object.keys(this.memoryDb);
      for (const key of keys) {
        if (Array.isArray(this.memoryDb[key])) {
          this.syncCollectionToMongo(key, this.memoryDb[key]);
        }
      }
    }
  }

  async syncMetaFlagToMongo(isCleared) {
    if (mongoose.connection.readyState !== 1) return;
    this.assertNeramacDatabaseScope();
    try {
      const MetaModel = getCollectionModel('app_meta');
      await MetaModel.findOneAndUpdate(
        { key: 'db_state' },
        { key: 'db_state', isCleared: Boolean(isCleared), updatedAt: new Date().toISOString() },
        { upsert: true, new: true }
      );
    } catch (err) {
      console.warn('[EnterpriseStoreModel] Mongo meta sync error:', err.message);
    }
  }

  async syncWithMongoOnStartup() {
    if (mongoose.connection.readyState !== 1) return;
    try {
      const seed = this.load();
      const collectionKeys = Object.keys(seed).filter(k => !k.startsWith('_'));
      const farmersCount = await getCollectionModel('farmers').countDocuments();
      const metaDoc = await getCollectionModel('app_meta').findOne({ key: 'db_state' }).lean();
      const isIntentionallyCleared = Boolean(metaDoc?.isCleared || seed._isCleared);

      if (farmersCount > 0 || isIntentionallyCleared) {
        const loaded = {};
        for (const key of collectionKeys) {
          const docs = await getCollectionModel(key).find({}, { _id: 0 }).lean();
          loaded[key] = this.dedupeItems(docs);
        }
        if (isIntentionallyCleared && farmersCount === 0) {
          loaded._isCleared = true;
        }
        this.memoryDb = loaded;
        // Persist locally only if content changed, avoiding unnecessary file writes on startup
        try {
          const nextJson = JSON.stringify(this.memoryDb, null, 2);
          const prevJson = fs.existsSync(DB_FILE) ? fs.readFileSync(DB_FILE, 'utf8') : null;
          if (prevJson !== nextJson) {
            fs.writeFileSync(DB_FILE, nextJson, 'utf8');
          }
        } catch (e) {}
        console.log(
          isIntentionallyCleared && farmersCount === 0
            ? '[DB] Hydrated cleared empty database state from MongoDB.'
            : '[DB] Hydrated enterprise store from individual MongoDB collections.'
        );
      } else {
        for (const key of collectionKeys) {
          if (Array.isArray(seed[key]) && seed[key].length > 0) {
            await getCollectionModel(key).deleteMany({});
            await getCollectionModel(key).insertMany(seed[key]);
          }
        }
        await this.syncMetaFlagToMongo(false);
        console.log('[DB] Seeded individual MongoDB collections with static enterprise data.');
      }
    } catch (err) {
      console.warn('[DB] Mongo startup sync skipped:', err.message);
    }
  }

  getAllCollections() {
    return this.load();
  }

  getCollection(name) {
    const db = this.load();
    return Array.isArray(db[name]) ? db[name] : [];
  }

  findById(collection, id) {
    return this.getCollection(collection).find(item => item.id === id || item.serialNumber === id) || null;
  }

  create(collection, record, schema) {
    const db = this.load();
    if (!Array.isArray(db[collection])) db[collection] = [];
    const validated = schema ? schema(record) : record;
    db[collection] = [validated, ...db[collection]];
    this.save([collection]);
    return validated;
  }

  updateById(collection, id, updates, schema) {
    const db = this.load();
    if (!Array.isArray(db[collection])) return null;
    let updatedItem = null;
    db[collection] = db[collection].map(item => {
      if (item.id === id || item.serialNumber === id) {
        const merged = { ...item, ...updates, updatedAt: new Date().toISOString() };
        updatedItem = schema ? schema(merged) : merged;
        return updatedItem;
      }
      return item;
    });
    if (updatedItem) this.save([collection]);
    return updatedItem;
  }

  deleteById(collection, id) {
    const db = this.load();
    if (!Array.isArray(db[collection])) return false;
    const before = db[collection].length;
    db[collection] = db[collection].filter(item => item.id !== id && item.serialNumber !== id);
    if (db[collection].length !== before) {
      this.save([collection]);
      return true;
    }
    return false;
  }

  patchCollections(partial) {
    const db = this.load();
    const changed = [];
    for (const [key, value] of Object.entries(partial || {})) {
      if (Array.isArray(value)) {
        db[key] = value;
        changed.push(key);
      }
    }
    if (Array.isArray(db.farmers) && db.farmers.length > 0 && db._isCleared) {
      db._isCleared = false;
      this.syncMetaFlagToMongo(false);
    }
    this.save(changed);
    return db;
  }

  async refreshFromMongo() {
    if (mongoose.connection.readyState !== 1) return this.load();
    try {
      // Wait for any in-flight Mongo writes from this process before reading cluster state
      if (this.mongoSyncQueues.size > 0) {
        await Promise.all([...this.mongoSyncQueues.values()]);
      }
      const seed = this.load();
      const collectionKeys = Object.keys(seed).filter(k => !k.startsWith('_'));
      const metaDoc = await getCollectionModel('app_meta').findOne({ key: 'db_state' }).lean();
      const farmersCount = await getCollectionModel('farmers').countDocuments();
      const isClusterCleared = Boolean(metaDoc?.isCleared) && farmersCount === 0;

      const loaded = {};
      for (const key of collectionKeys) {
        const docs = await getCollectionModel(key).find({}, { _id: 0 }).lean();
        loaded[key] = this.dedupeItems(docs);
      }
      loaded._isCleared = isClusterCleared;
      this.memoryDb = loaded;
      try {
        const nextJson = JSON.stringify(this.memoryDb, null, 2);
        const prevJson = fs.existsSync(DB_FILE) ? fs.readFileSync(DB_FILE, 'utf8') : null;
        if (prevJson !== nextJson) {
          fs.writeFileSync(DB_FILE, nextJson, 'utf8');
        }
      } catch (e) {}
    } catch (err) {
      console.warn('[DB] Mongo refresh skipped:', err.message);
    }
    return this.load();
  }

  async clearAll() {
    this.assertNeramacDatabaseScope();
    const db = this.load();
    for (const col of OPERATIONAL_COLLECTIONS) {
      db[col] = [];
    }
    db._isCleared = true;
    this.memoryDb = db;

    try {
      const dir = path.dirname(DB_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(this.memoryDb, null, 2), 'utf8');
    } catch (err) {
      console.warn('[EnterpriseStoreModel] File persist skipped:', err.message);
    }

    if (mongoose.connection.readyState === 1) {
      await Promise.all(
        OPERATIONAL_COLLECTIONS.map(col => this.syncCollectionToMongoNow(col, []))
      );
      await this.syncMetaFlagToMongo(true);
    }
    return this.memoryDb;
  }

  async reset() {
    this.assertNeramacDatabaseScope();
    this.memoryDb = { ...this.initialDataFn(), _isCleared: false };
    try {
      const dir = path.dirname(DB_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(this.memoryDb, null, 2), 'utf8');
    } catch (err) {
      console.warn('[EnterpriseStoreModel] File persist skipped:', err.message);
    }

    if (mongoose.connection.readyState === 1) {
      const arrayKeys = Object.keys(this.memoryDb).filter(k => Array.isArray(this.memoryDb[k]));
      await Promise.all(
        arrayKeys.map(col => this.syncCollectionToMongoNow(col, this.memoryDb[col]))
      );
      await this.syncMetaFlagToMongo(false);
    }
    return this.memoryDb;
  }
}

module.exports = EnterpriseStoreModel;
