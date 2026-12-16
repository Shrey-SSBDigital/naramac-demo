const express = require('express');
const router = express.Router();
const controller = require('../controllers/enterpriseController');

// Store-wide sync & snapshot endpoints
router.get('/store', controller.getStoreSnapshot);
router.put('/store', controller.syncStoreState);
router.post('/reset', controller.resetStoreState);
router.post('/clear', controller.clearStoreState);

// Dynamic stakeholder roles & farmer profile/assets endpoints
router.get('/stakeholders/roles', controller.getDynamicStakeholderRoles);
router.get('/farmers/:id/assets', controller.getFarmerAssets);
router.patch('/farmers/:id/profile', controller.updateFarmerProfile);

// Generic CRUD routes for all enterprise collections
router.get('/:collection', controller.listCollection);
router.get('/:collection/:id', controller.getItem);
router.post('/:collection', controller.createItem);
router.patch('/:collection/:id', controller.updateItem);
router.delete('/:collection/:id', controller.deleteItem);

module.exports = router;
