const express = require('express');
const router = express.Router();
const controller = require('../controllers/farmerController');

// Dynamic Stakeholder Roles
router.get('/roles', controller.getDynamicStakeholderRoles);

// Farmer Applications
router.get('/applications', controller.listApplications);
router.get('/applications/:id', controller.getApplication);
router.post('/applications', controller.createApplication);
router.patch('/applications/:id', controller.updateApplication);
router.delete('/applications/:id', controller.deleteApplication);

// Farmers CRUD & Profile/Assets
router.get('/', controller.listFarmers);
router.get('/:id', controller.getFarmer);
router.post('/', controller.createFarmer);
router.patch('/:id', controller.updateFarmer);
router.delete('/:id', controller.deleteFarmer);
router.get('/:id/assets', controller.getFarmerAssets);
router.patch('/:id/profile', controller.updateFarmerProfile);

module.exports = router;
