const { createCollectionHandlers } = require('./crudFactory');

exports.movements = createCollectionHandlers('movements');
exports.aggregations = createCollectionHandlers('aggregations');
exports.distillations = createCollectionHandlers('distillations');
exports.labTests = createCollectionHandlers('labTests');
exports.finishedProducts = createCollectionHandlers('finishedProducts');
exports.exportBatches = createCollectionHandlers('exportBatches');
exports.shipmentLots = createCollectionHandlers('shipmentLots');
exports.domesticSales = createCollectionHandlers('domesticSales');
exports.permits = createCollectionHandlers('permits');
exports.auditLogs = createCollectionHandlers('auditLogs');
