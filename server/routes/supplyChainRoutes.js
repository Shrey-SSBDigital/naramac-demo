const express = require('express');
const router = express.Router();
const controller = require('../controllers/supplyChainController');

function registerCrud(prefix, handlers) {
  router.get(prefix, handlers.list);
  router.get(`${prefix}/:id`, handlers.getById);
  router.post(prefix, handlers.create);
  router.patch(`${prefix}/:id`, handlers.update);
  router.delete(`${prefix}/:id`, handlers.remove);
}

registerCrud('/movements', controller.movements);
registerCrud('/aggregations', controller.aggregations);
registerCrud('/distillations', controller.distillations);
registerCrud('/lab-tests', controller.labTests);
registerCrud('/finished-products', controller.finishedProducts);
registerCrud('/export-batches', controller.exportBatches);
registerCrud('/shipment-lots', controller.shipmentLots);
registerCrud('/domestic-sales', controller.domesticSales);
registerCrud('/permits', controller.permits);
registerCrud('/audit-logs', controller.auditLogs);

module.exports = router;
