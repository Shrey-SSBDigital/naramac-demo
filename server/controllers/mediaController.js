const storeModel = require('../models/storeInstance');
const {
  MediaSchema,
  parseDataUrl,
  saveMediaBinary,
  readMediaBinary,
  deleteMediaBinary
} = require('../models/MediaModel');

// POST /api/media/upload
exports.uploadMedia = (req, res) => {
  try {
    const { dataUrl, fileName, category, entityType, entityId, farmerId } = req.body || {};
    if (!dataUrl) {
      return res.status(400).json({ success: false, error: 'dataUrl is required' });
    }

    const parsed = parseDataUrl(dataUrl);
    if (!parsed) {
      return res.status(400).json({ success: false, error: 'Invalid base64 dataUrl format' });
    }

    const base = MediaSchema({
      fileName: fileName || `capture-${Date.now()}.jpg`,
      mimeType: parsed.mimeType,
      category: category || 'FIELD_PHOTO',
      entityType: entityType || '',
      entityId: entityId || '',
      farmerId: farmerId || ''
    });

    const { diskFileName, sha256, sizeBytes } = saveMediaBinary(base.id, parsed.buffer, parsed.mimeType);
    const record = {
      ...base,
      diskFileName,
      sha256,
      sizeBytes,
      url: `/api/media/${base.id}`
    };

    storeModel.create('mediaFiles', record, MediaSchema);
    res.status(201).json({ success: true, data: record });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

// GET /api/media
exports.listMedia = (req, res) => {
  const { farmerId, entityId, category } = req.query || {};
  let items = storeModel.getCollection('mediaFiles');
  if (farmerId) items = items.filter(m => m.farmerId === farmerId);
  if (entityId) items = items.filter(m => m.entityId === entityId);
  if (category) items = items.filter(m => m.category === category);
  res.json({ success: true, count: items.length, data: items });
};

// GET /api/media/:id
exports.getMediaFile = (req, res) => {
  const record = storeModel.findById('mediaFiles', req.params.id);
  const binary = readMediaBinary(record);
  if (!record || !binary) {
    return res.status(404).json({ success: false, error: 'Media file not found' });
  }
  res.setHeader('Content-Type', binary.mimeType || 'image/jpeg');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('X-Content-SHA256', record.sha256 || '');
  res.send(binary.buffer);
};

// DELETE /api/media/:id
exports.deleteMedia = (req, res) => {
  const record = storeModel.findById('mediaFiles', req.params.id);
  if (!record) {
    return res.status(404).json({ success: false, error: 'Media file not found' });
  }
  deleteMediaBinary(record);
  storeModel.deleteById('mediaFiles', req.params.id);
  res.json({ success: true, deletedId: req.params.id });
};
