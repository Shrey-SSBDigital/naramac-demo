/**
 * Media / Photo & Document Storage Model
 * Stores binary files in server/uploads/ (with in-memory fallback on read-only serverless)
 * and persists metadata + SHA-256 checksums in the enterprise store.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const UPLOAD_DIR = path.join(__dirname, '../uploads');
const memoryMediaStore = new Map();

function parseDataUrl(dataUrl) {
  const match = /^data:([^;]+);base64,(.+)$/.exec(String(dataUrl || ''));
  if (!match) return null;
  return {
    mimeType: match[1],
    buffer: Buffer.from(match[2], 'base64')
  };
}

function extensionFromMime(mimeType = '') {
  if (mimeType.includes('jpeg') || mimeType.includes('jpg')) return 'jpg';
  if (mimeType.includes('png')) return 'png';
  if (mimeType.includes('webp')) return 'webp';
  if (mimeType.includes('pdf')) return 'pdf';
  return 'bin';
}

function MediaSchema(data = {}) {
  return {
    id: data.id || `MED-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    fileName: data.fileName || 'capture.jpg',
    mimeType: data.mimeType || 'image/jpeg',
    sizeBytes: Number(data.sizeBytes) || 0,
    sha256: data.sha256 || '',
    category: data.category || 'FIELD_PHOTO',
    entityType: data.entityType || '',
    entityId: data.entityId || '',
    farmerId: data.farmerId || '',
    diskFileName: data.diskFileName || '',
    url: data.url || '',
    createdAt: data.createdAt || new Date().toISOString()
  };
}

function saveMediaBinary(id, buffer, mimeType) {
  const ext = extensionFromMime(mimeType);
  const diskFileName = `${id}.${ext}`;
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

  memoryMediaStore.set(id, { buffer, mimeType, diskFileName });

  try {
    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }
    fs.writeFileSync(path.join(UPLOAD_DIR, diskFileName), buffer);
  } catch (err) {
    console.warn('[MediaModel] Disk write skipped (in-memory active):', err.message);
  }

  return { diskFileName, sha256, sizeBytes: buffer.length };
}

function readMediaBinary(record) {
  if (!record) return null;
  if (memoryMediaStore.has(record.id)) {
    return memoryMediaStore.get(record.id);
  }
  if (record.diskFileName) {
    const filePath = path.join(UPLOAD_DIR, record.diskFileName);
    if (fs.existsSync(filePath)) {
      return {
        buffer: fs.readFileSync(filePath),
        mimeType: record.mimeType || 'application/octet-stream',
        diskFileName: record.diskFileName
      };
    }
  }
  if (record.dataUrl) {
    const parsed = parseDataUrl(record.dataUrl);
    if (parsed) return parsed;
  }
  return null;
}

function deleteMediaBinary(record) {
  if (!record) return;
  memoryMediaStore.delete(record.id);
  if (record.diskFileName) {
    try {
      const filePath = path.join(UPLOAD_DIR, record.diskFileName);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch (err) {
      console.warn('[MediaModel] Disk delete skipped:', err.message);
    }
  }
}

module.exports = {
  MediaSchema,
  parseDataUrl,
  saveMediaBinary,
  readMediaBinary,
  deleteMediaBinary
};
