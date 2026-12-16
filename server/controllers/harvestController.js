const { createCollectionHandlers } = require('./crudFactory');

exports.harvests = createCollectionHandlers('harvests');
exports.harvestBatches = createCollectionHandlers('harvestBatches');
