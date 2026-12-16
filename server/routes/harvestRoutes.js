const express = require('express');
const router = express.Router();
const controller = require('../controllers/harvestController');

// Harvest Batches
router.get('/batches', controller.harvestBatches.list);
router.get('/batches/:id', controller.harvestBatches.getById);
router.post('/batches', controller.harvestBatches.create);
router.patch('/batches/:id', controller.harvestBatches.update);
router.delete('/batches/:id', controller.harvestBatches.remove);

// Harvest Applications
router.get('/', controller.harvests.list);
router.get('/:id', controller.harvests.getById);
router.post('/', controller.harvests.create);
router.patch('/:id', controller.harvests.update);
router.delete('/:id', controller.harvests.remove);

module.exports = router;
