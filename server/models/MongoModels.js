const mongoose = require('mongoose');

const modelCache = new Map();

/**
 * Returns a Mongoose model bound to a dedicated MongoDB collection
 * (e.g., 'farmers', 'plantations', 'pologens', 'trees', 'harvests', etc.).
 */
function getCollectionModel(collectionName) {
  if (modelCache.has(collectionName)) {
    return modelCache.get(collectionName);
  }
  const schema = new mongoose.Schema(
    { id: { type: String, index: true } },
    { strict: false, timestamps: true, collection: collectionName, versionKey: false }
  );
  const model =
    mongoose.models[`Col_${collectionName}`] ||
    mongoose.model(`Col_${collectionName}`, schema, collectionName);
  modelCache.set(collectionName, model);
  return model;
}

module.exports = { getCollectionModel };
