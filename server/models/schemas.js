/**
 * Unified Schema Registry for NERAMAC ASCTS
 * Re-exports modular domain schemas from FarmerModel, PlantationModel, HarvestModel, SupplyChainModel, and MediaModel.
 */

const { FarmerSchema, FarmerApplicationSchema } = require('./FarmerModel');
const { PlantationSchema, PologenSchema, MatureTreeSchema, InoculationSchema } = require('./PlantationModel');
const { HarvestApplicationSchema, HarvestBatchSchema } = require('./HarvestModel');
const {
  LotSchema,
  ProcessingBatchSchema,
  LabTestSchema,
  VaultProductSchema,
  OrderSchema,
  TransitPermitSchema,
  MovementLogSchema,
  AuditLogSchema
} = require('./SupplyChainModel');
const { MediaSchema } = require('./MediaModel');

const SCHEMAS = {
  farmers: FarmerSchema,
  farmerApplications: FarmerApplicationSchema,
  plantations: PlantationSchema,
  pologens: PologenSchema,
  trees: MatureTreeSchema,
  inoculations: InoculationSchema,
  harvests: HarvestApplicationSchema,
  harvestBatches: HarvestBatchSchema,
  movements: MovementLogSchema,
  lots: LotSchema,
  aggregatorLots: LotSchema,
  distillations: ProcessingBatchSchema,
  processingBatches: ProcessingBatchSchema,
  labTests: LabTestSchema,
  vaultProducts: VaultProductSchema,
  orders: OrderSchema,
  permits: TransitPermitSchema,
  auditLogs: AuditLogSchema,
  mediaFiles: MediaSchema
};

module.exports = {
  SCHEMAS,
  FarmerSchema,
  FarmerApplicationSchema,
  PlantationSchema,
  PologenSchema,
  MatureTreeSchema,
  InoculationSchema,
  HarvestApplicationSchema,
  HarvestBatchSchema,
  MovementSchema: MovementLogSchema,
  MovementLogSchema,
  LotSchema,
  ProcessingRunSchema: ProcessingBatchSchema,
  ProcessingBatchSchema,
  LabTestSchema,
  VaultProductSchema,
  OrderSchema,
  TransitPermitSchema,
  AuditLogSchema,
  MediaSchema
};
