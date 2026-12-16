const mongoose = require('mongoose');
const dns = require('dns');

let mongoConnected = false;
let lastMongoError = null;

const RESERVED_SYSTEM_DBS = new Set(['admin', 'local', 'config', 'test']);
const ALLOWED_NERAMAC_DB_PATTERN = /^(neramac|naramac)(?:[-_][a-z0-9]+)*$/i;

function isAllowedNeramacDbName(dbName) {
  if (!dbName || typeof dbName !== 'string') return false;
  const normalized = dbName.trim().toLowerCase();
  if (!normalized || RESERVED_SYSTEM_DBS.has(normalized)) return false;
  return ALLOWED_NERAMAC_DB_PATTERN.test(normalized);
}

function extractDbNameFromUri(mongoUri) {
  try {
    const parsed = new URL(mongoUri);
    const rawPath = (parsed.pathname || '').replace(/^\/+|\/+$/g, '');
    return rawPath.split('/')[0] || '';
  } catch (e) {
    return '';
  }
}

async function connectDatabase() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.warn('[DB] MONGO_URI not set in environment. Running with local JSON/memory store.');
    return false;
  }

  const targetDbName = (process.env.NERAMAC_DB_NAME || extractDbNameFromUri(mongoUri)).trim();
  if (!isAllowedNeramacDbName(targetDbName)) {
    mongoConnected = false;
    lastMongoError = `Refused connection: database "${targetDbName || '(unspecified)'}" is not an authorized NERAMAC database.`;
    console.error(`[DB] ${lastMongoError}`);
    return false;
  }

  try {
    if (mongoUri.startsWith('mongodb+srv://')) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }
    await mongoose.connect(mongoUri, {
      dbName: targetDbName,
      serverSelectionTimeoutMS: 5000
    });
    if (!isAllowedNeramacDbName(mongoose.connection.name)) {
      const badName = mongoose.connection.name;
      await mongoose.disconnect();
      throw new Error(`Connected database "${badName}" is outside NERAMAC scope.`);
    }
    mongoConnected = true;
    lastMongoError = null;
    console.log(`[DB] Connected exclusively to NERAMAC database: ${mongoose.connection.name}`);
    return true;
  } catch (err) {
    mongoConnected = false;
    lastMongoError = err.message;
    console.warn(`[DB] MongoDB unavailable (${err.message}). Falling back to local JSON/memory store.`);
    return false;
  }
}

function getDatabaseStatus() {
  return {
    mongoConfigured: Boolean(process.env.MONGO_URI),
    mongoConnected,
    readyState: mongoose.connection.readyState,
    dbName: mongoConnected ? mongoose.connection.name : null,
    fallbackMode: mongoConnected ? 'NONE' : 'FILE_AND_MEMORY',
    lastError: lastMongoError
  };
}

module.exports = {
  connectDatabase,
  getDatabaseStatus,
  isAllowedNeramacDbName
};
