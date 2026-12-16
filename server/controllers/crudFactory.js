const storeModel = require('../models/storeInstance');
const { SCHEMAS } = require('../models/schemas');

/**
 * Creates standardized REST CRUD handlers for any domain collection.
 */
function createCollectionHandlers(collectionName) {
  const schema = SCHEMAS[collectionName] || null;

  return {
    list: (req, res) => {
      let items = storeModel.getCollection(collectionName);
      const { farmerId, status, plantationId } = req.query || {};
      if (farmerId) items = items.filter(i => i.farmerId === farmerId || i.id === farmerId);
      if (status) items = items.filter(i => i.status === status);
      if (plantationId) items = items.filter(i => i.plantationId === plantationId);
      res.json({ success: true, count: items.length, data: items });
    },

    getById: (req, res) => {
      const item = storeModel.findById(collectionName, req.params.id);
      if (!item) {
        return res.status(404).json({ success: false, error: `${collectionName} record '${req.params.id}' not found` });
      }
      res.json({ success: true, data: item });
    },

    create: (req, res) => {
      try {
        const created = storeModel.create(collectionName, req.body || {}, schema);
        res.status(201).json({ success: true, data: created });
      } catch (err) {
        res.status(400).json({ success: false, error: err.message });
      }
    },

    update: (req, res) => {
      try {
        const updated = storeModel.updateById(collectionName, req.params.id, req.body || {}, schema);
        if (!updated) {
          return res.status(404).json({ success: false, error: `${collectionName} record '${req.params.id}' not found` });
        }
        res.json({ success: true, data: updated });
      } catch (err) {
        res.status(400).json({ success: false, error: err.message });
      }
    },

    remove: (req, res) => {
      const deleted = storeModel.deleteById(collectionName, req.params.id);
      if (!deleted) {
        return res.status(404).json({ success: false, error: `${collectionName} record '${req.params.id}' not found` });
      }
      res.json({ success: true, deletedId: req.params.id });
    }
  };
}

module.exports = { createCollectionHandlers };
