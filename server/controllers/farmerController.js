const storeModel = require('../models/storeInstance');
const { FarmerSchema } = require('../models/FarmerModel');
const { createCollectionHandlers } = require('./crudFactory');

const farmerHandlers = createCollectionHandlers('farmers');
const applicationHandlers = createCollectionHandlers('farmerApplications');

exports.listFarmers = farmerHandlers.list;
exports.getFarmer = farmerHandlers.getById;
exports.createFarmer = farmerHandlers.create;
exports.updateFarmer = farmerHandlers.update;
exports.deleteFarmer = farmerHandlers.remove;

exports.listApplications = applicationHandlers.list;
exports.getApplication = applicationHandlers.getById;
exports.createApplication = applicationHandlers.create;
exports.updateApplication = applicationHandlers.update;
exports.deleteApplication = applicationHandlers.remove;

exports.getFarmerAssets = (req, res) => {
  const { id } = req.params;
  const farmer = storeModel.findById('farmers', id);
  if (!farmer) {
    return res.status(404).json({ success: false, error: 'Farmer not found' });
  }
  res.json({
    success: true,
    farmer,
    plantations: storeModel.getCollection('plantations').filter(p => p.farmerId === id),
    pologens: storeModel.getCollection('pologens').filter(p => p.farmerId === id),
    trees: storeModel.getCollection('trees').filter(t => t.farmerId === id),
    harvests: storeModel.getCollection('harvests').filter(h => h.farmerId === id),
    harvestBatches: storeModel.getCollection('harvestBatches').filter(b => b.farmerId === id)
  });
};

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
      { ...req.body, documents: mergedDocuments },
      FarmerSchema
    );
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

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
