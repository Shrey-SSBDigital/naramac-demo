/**
 * Supply Chain Domain Models / Schemas
 * Lots, Processing Batches, Lab Tests, Vault Products, Orders, Permits, Movements & Audit Logs
 */

function LotSchema(data = {}) {
  return {
    id: data.id || `LOT-AS-2026-${Date.now().toString().slice(-3)}`,
    lotCode: data.lotCode || data.id,
    depotId: data.depotId || 'DEP-AS-01',
    depotName: data.depotName || 'Golaghat Central Depot',
    totalWeightKg: Number(data.totalWeightKg || data.weightKg) || 0,
    sourceHarvestBatchIds: Array.isArray(data.sourceHarvestBatchIds) ? data.sourceHarvestBatchIds : [],
    status: data.status || 'STORED_AT_DEPOT',
    ...data
  };
}

function ProcessingBatchSchema(data = {}) {
  return {
    id: data.id || `PRC-AS-2026-${Date.now().toString().slice(-3)}`,
    lotId: data.lotId || '',
    productType: data.productType || 'AGARWOOD_OIL',
    inputWeightKg: Number(data.inputWeightKg) || 0,
    outputYield: Number(data.outputYield) || 0,
    outputUnit: data.outputUnit || 'ml',
    status: data.status || 'IN_DISTILLATION',
    ...data
  };
}

function LabTestSchema(data = {}) {
  return {
    id: data.id || `LAB-2026-${Date.now().toString().slice(-3)}`,
    processingBatchId: data.processingBatchId || '',
    reportFileName: data.reportFileName || '',
    reportDataUrl: data.reportDataUrl || null,
    status: data.status || 'PENDING_REVIEW',
    remarks: data.remarks || '',
    ...data
  };
}

function VaultProductSchema(data = {}) {
  return {
    id: data.id || `VLT-2026-${Date.now().toString().slice(-4)}`,
    serialNumber: data.serialNumber || data.id,
    processingBatchId: data.processingBatchId || '',
    productType: data.productType || 'AGARWOOD_OIL',
    status: data.status || 'IN_VAULT',
    ...data
  };
}

function OrderSchema(data = {}) {
  return {
    id: data.id || `ORD-2026-${Date.now().toString().slice(-4)}`,
    buyerName: data.buyerName || '',
    productSerial: data.productSerial || '',
    status: data.status || 'CONFIRMED',
    ...data
  };
}

function TransitPermitSchema(data = {}) {
  return {
    id: data.id || `TP-AS-2026-${Date.now().toString().slice(-4)}`,
    permitNumber: data.permitNumber || data.id,
    status: data.status || 'ACTIVE',
    ...data
  };
}

function MovementLogSchema(data = {}) {
  return {
    id: data.id || `MOV-${Date.now().toString().slice(-5)}`,
    stage: data.stage || 'FARM_TO_DEPOT',
    timestamp: data.timestamp || new Date().toISOString(),
    ...data
  };
}

function AuditLogSchema(data = {}) {
  return {
    id: data.id || `AUD-${Date.now().toString().slice(-6)}`,
    action: data.action || 'EVENT',
    module: data.module || 'System',
    timestamp: data.timestamp || new Date().toISOString(),
    ...data
  };
}

module.exports = {
  LotSchema,
  ProcessingBatchSchema,
  LabTestSchema,
  VaultProductSchema,
  OrderSchema,
  TransitPermitSchema,
  MovementLogSchema,
  AuditLogSchema
};
