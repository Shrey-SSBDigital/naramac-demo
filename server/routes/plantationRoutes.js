const express = require('express');
const router = express.Router();
const controller = require('../controllers/plantationController');

function registerCrud(prefix, handlers) {
  router.get(prefix, handlers.list);
  router.get(`${prefix}/:id`, handlers.getById);
  router.post(prefix, handlers.create);
  router.patch(`${prefix}/:id`, handlers.update);
  router.delete(`${prefix}/:id`, handlers.remove);
}

registerCrud('/plots', controller.plantations);
registerCrud('/pologens', controller.pologens);
router.post('/trees/batch', controller.createTreesBatch);
registerCrud('/trees', controller.trees);
registerCrud('/inoculations', controller.inoculations);

// Root aliases for /api/plantations
router.get('/', controller.plantations.list);
router.post('/', controller.plantations.create);
router.get('/:id', controller.plantations.getById);
router.patch('/:id', controller.plantations.update);
router.delete('/:id', controller.plantations.remove);

module.exports = router;
