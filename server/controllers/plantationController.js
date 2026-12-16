const storeModel = require('../models/storeInstance');
const { MatureTreeSchema } = require('../models/PlantationModel');
const { createCollectionHandlers } = require('./crudFactory');

exports.plantations = createCollectionHandlers('plantations');
exports.pologens = createCollectionHandlers('pologens');
exports.trees = createCollectionHandlers('trees');
exports.inoculations = createCollectionHandlers('inoculations');

exports.createTreesBatch = (req, res) => {
  try {
    const items = Array.isArray(req.body?.trees) ? req.body.trees : (Array.isArray(req.body) ? req.body : []);
    if (items.length === 0) {
      return res.status(400).json({ success: false, error: 'trees array is required' });
    }
    const created = items.map(item => storeModel.create('trees', item, MatureTreeSchema));
    res.status(201).json({ success: true, count: created.length, data: created });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};
