/**
 * Harvest Application & Harvest Batch Domain Models / Schemas
 */

function HarvestApplicationSchema(data = {}) {
  return {
    id: data.id || `HAU-2026-${Date.now().toString().slice(-3)}`,
    farmerId: data.farmerId || '',
    farmerName: data.farmerName || '',
    treeId: data.treeId || '',
    estimatedWeightKg: Number(data.estimatedWeightKg || data.estimatedQuantity) || 0,
    dfoDivision: data.dfoDivision || 'DFO Golaghat Forest Division, Assam',
    photoUrl: data.photoUrl || null,
    stumpPhotoUrl: data.stumpPhotoUrl || null,
    status: data.status || 'SUBMITTED_AWAITING_DFO',
    applicationDate: data.applicationDate || new Date().toISOString().split('T')[0],
    ...data
  };
}

function HarvestBatchSchema(data = {}) {
  return {
    id: data.id || `HBT-AS-2026-${Date.now().toString().slice(-3)}`,
    farmerId: data.farmerId || '',
    farmerName: data.farmerName || '',
    treeId: data.treeId || '',
    netWeightKg: Number(data.netWeightKg) || 0,
    transitPassNumber: data.transitPassNumber || '',
    stumpPhotoUrl: data.stumpPhotoUrl || null,
    status: data.status || 'READY_FOR_DISPATCH',
    ...data
  };
}

module.exports = {
  HarvestApplicationSchema,
  HarvestBatchSchema
};
