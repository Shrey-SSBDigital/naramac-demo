const mongoose = require('mongoose');
const dns = require('dns');

let mongoConnected = false;
let lastMongoError = null;

async function connectDatabase() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.warn('[DB] MONGO_URI not set in environment. Running with local JSON/memory store.');
    return false;
  }

  try {
    if (mongoUri.startsWith('mongodb+srv://')) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000
    });
    mongoConnected = true;
    lastMongoError = null;
    console.log(`[DB] Connected to MongoDB via process.env.MONGO_URI (${mongoose.connection.name})`);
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
  getDatabaseStatus
};
