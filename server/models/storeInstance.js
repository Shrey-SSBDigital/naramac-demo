const EnterpriseStoreModel = require('./BaseModel');
const seedData = require('../data/enterpriseSeedData');

const clone = (arr) => (Array.isArray(arr) ? JSON.parse(JSON.stringify(arr)) : []);

const INITIAL_COLLECTIONS = () => ({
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
});

const storeModel = new EnterpriseStoreModel(INITIAL_COLLECTIONS);

// If enterpriseDb.json was previously initialized empty (and not intentionally cleared), re-seed it from backend static data
const current = storeModel.getAllCollections();
if (!current._isCleared && (!Array.isArray(current.farmers) || current.farmers.length === 0)) {
  storeModel.reset();
}

module.exports = storeModel;
