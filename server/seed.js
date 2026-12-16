const path = require('path');
const dns = require('dns');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const seedData = require('./data/enterpriseSeedData');
const { getCollectionModel } = require('./models/MongoModels');

const clone = (arr) => (Array.isArray(arr) ? JSON.parse(JSON.stringify(arr)) : []);

function buildInitialCollections() {
  return {
    farmers: clone(seedData.MOCK_FARMERS),
    farmerApplications: clone(seedData.MOCK_FARMER_APPLICATIONS),
    plantations: clone(seedData.MOCK_PLANTATIONS),
    pologens: clone(seedData.MOCK_POLOGENS),
    trees: clone(seedData.MOCK_TREES),
    inoculations: clone(seedData.MOCK_INOCULATIONS),
    harvests: clone(seedData.MOCK_HARVESTS),
    harvestBatches: clone(seedData.MOCK_HARVEST_BATCHES),
    permits: clone(seedData.MOCK_PERMITS),
    movements: clone(seedData.MOCK_MOVEMENTS),
    aggregations: clone(seedData.MOCK_AGGREGATIONS),
    distillations: clone(seedData.MOCK_DISTILLATIONS),
    labTests: clone(seedData.MOCK_LAB_TESTS),
    finishedProducts: clone(seedData.MOCK_FINISHED_PRODUCTS),
    exportBatches: clone(seedData.MOCK_EXPORT_BATCHES),
    shipmentLots: clone(seedData.MOCK_SHIPMENT_LOTS),
    domesticSales: clone(seedData.MOCK_DOMESTIC_SALES),
    inventory: clone(seedData.MOCK_INVENTORY),
    auditLogs: clone(seedData.MOCK_AUDIT_LOGS),
    collectionCentres: clone(seedData.MOCK_COLLECTION_CENTRES),
    processingCentres: clone(seedData.MOCK_PROCESSING_CENTRES),
    facilities: clone(seedData.MOCK_FACILITIES),
    userRoles: clone(seedData.USER_ROLES),
    mediaFiles: []
  };
}

async function runSeed() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('[Seed] MONGO_URI is missing in server/.env');
    process.exit(1);
  }

  if (mongoUri.startsWith('mongodb+srv://')) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }

  console.log('[Seed] Connecting to MongoDB...');
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
  console.log(`[Seed] Connected to database: ${mongoose.connection.name}`);

  // Remove legacy single-snapshot collection if present
  const existingCols = await mongoose.connection.db.listCollections().toArray();
  if (existingCols.some(c => c.name === 'enterprisesnapshots')) {
    await mongoose.connection.db.dropCollection('enterprisesnapshots');
    console.log('[Seed] Dropped legacy enterprisesnapshots collection.');
  }

  const collections = buildInitialCollections();
  console.log(`[Seed] Seeding ${Object.keys(collections).length} individual collections under '${mongoose.connection.name}':`);

  for (const [colName, docs] of Object.entries(collections)) {
    const Model = getCollectionModel(colName);
    await Model.deleteMany({});
    if (docs.length > 0) {
      await Model.insertMany(docs);
    } else {
      await mongoose.connection.db.createCollection(colName).catch(() => {});
    }
    console.log(`  - ${colName}: ${docs.length} document(s)`);
  }

  await mongoose.disconnect();
  console.log('[Seed] Done.');
}

runSeed().catch((err) => {
  console.error('[Seed] Failed:', err.message);
  process.exit(1);
});
