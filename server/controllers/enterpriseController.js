const storeModel = require('../models/storeInstance');
const { SCHEMAS } = require('../models/schemas');

// GET /api/enterprise/store
exports.getStoreSnapshot = async (req, res) => {
  const data = await storeModel.refreshFromMongo();
  res.json({ success: true, isCleared: Boolean(data._isCleared), data });
};

// PUT /api/enterprise/store
exports.syncStoreState = async (req, res) => {
  try {
    const updated = storeModel.patchCollections(req.body);
    if (storeModel.mongoSyncQueues && storeModel.mongoSyncQueues.size > 0) {
      await Promise.all([...storeModel.mongoSyncQueues.values()]);
    }
    res.json({ success: true, isCleared: Boolean(updated._isCleared), data: updated });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

function requireNeramacAdmin(req, res) {
  const role = String(req.headers['x-user-role'] || '').trim().toUpperCase();
  if (role !== 'NERAMAC_ADMIN') {
    res.status(403).json({
      success: false,
      error: 'Permission denied: only NERAMAC_ADMIN is authorized to reset or clear the NERAMAC database.'
    });
    return false;
  }
  return true;
}

// POST /api/enterprise/reset (Fill Demo Data)
exports.resetStoreState = async (req, res) => {
  if (!requireNeramacAdmin(req, res)) return;
  try {
    storeModel.assertNeramacDatabaseScope();
    const data = await storeModel.reset();
    res.json({ success: true, message: 'Demo dataset loaded into NERAMAC database', isCleared: false, data });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, error: err.message });
  }
};

// POST /api/enterprise/clear (Clear All Operational DB Data)
exports.clearStoreState = async (req, res) => {
  if (!requireNeramacAdmin(req, res)) return;
  try {
    storeModel.assertNeramacDatabaseScope();
    const data = await storeModel.clearAll();
    res.json({ success: true, message: 'All NERAMAC database records cleared', isCleared: true, data });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, error: err.message });
  }
};

// GET /api/enterprise/stakeholders/roles
exports.getDynamicStakeholderRoles = (req, res) => {
  const farmers = storeModel.getCollection('farmers');
  const farmerRoles = farmers.map(f => ({
    role: 'FARMER',
    farmerId: f.id,
    farmerName: f.name,
    roleName: `Farmer: ${f.name} (${f.id})`,
    badge: f.cluster || f.district || 'Grower',
    username: `farmer.${String(f.id).toLowerCase().replace(/[^a-z0-9]/g, '')}`,
    defaultRoute: '/dashboard'
  }));
  res.json({ success: true, farmerRoles });
};

// GET /api/enterprise/farmers/:id/assets
exports.getFarmerAssets = (req, res) => {
  const { id } = req.params;
  const farmer = storeModel.findById('farmers', id);
  if (!farmer) {
    return res.status(404).json({ success: false, error: 'Farmer not found' });
  }
  const plantations = storeModel.getCollection('plantations').filter(p => p.farmerId === id);
  const pologens = storeModel.getCollection('pologens').filter(p => p.farmerId === id);
  const trees = storeModel.getCollection('trees').filter(t => t.farmerId === id);
  const harvests = storeModel.getCollection('harvests').filter(h => h.farmerId === id);
  const harvestBatches = storeModel.getCollection('harvestBatches').filter(b => b.farmerId === id);

  res.json({
    success: true,
    farmer,
    plantations,
    pologens,
    trees,
    harvests,
    harvestBatches
  });
};

// PATCH /api/enterprise/farmers/:id/profile
exports.updateFarmerProfile = (req, res) => {
  try {
    const { id } = req.params;
    const existing = storeModel.findById('farmers', id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Farmer not found' });
    }
    const mergedDocuments = {
      ...(existing.documents || {}),
      ...(req.body.documents || {})
    };
    const updated = storeModel.updateById(
      'farmers',
      id,
      {
        ...req.body,
        documents: mergedDocuments
      },
      SCHEMAS.farmers
    );
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// GET /api/enterprise/:collection
exports.listCollection = (req, res) => {
  const { collection } = req.params;
  const { farmerId } = req.query;
  let items = storeModel.getCollection(collection);
  if (farmerId) {
    items = items.filter(item => item.farmerId === farmerId);
  }
  res.json({ success: true, count: items.length, data: items });
};

// GET /api/enterprise/:collection/:id
exports.getItem = (req, res) => {
  const { collection, id } = req.params;
  const item = storeModel.findById(collection, id);
  if (!item) {
    return res.status(404).json({ success: false, error: 'Record not found' });
  }
  res.json({ success: true, data: item });
};

// POST /api/enterprise/:collection
exports.createItem = (req, res) => {
  try {
    const { collection } = req.params;
    const schema = SCHEMAS[collection];
    const created = storeModel.create(collection, req.body, schema);
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// PATCH /api/enterprise/:collection/:id
exports.updateItem = (req, res) => {
  try {
    const { collection, id } = req.params;
    const schema = SCHEMAS[collection];
    const updated = storeModel.updateById(collection, id, req.body, schema);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Record not found' });
    }
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// DELETE /api/enterprise/:collection/:id
exports.deleteItem = (req, res) => {
  const { collection, id } = req.params;
  const deleted = storeModel.deleteById(collection, id);
  if (!deleted) {
    return res.status(404).json({ success: false, error: 'Record not found' });
  }
  res.json({ success: true, deletedId: id });
};
