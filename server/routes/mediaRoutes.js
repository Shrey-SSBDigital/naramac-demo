const express = require('express');
const router = express.Router();
const controller = require('../controllers/mediaController');

router.post('/upload', controller.uploadMedia);
router.get('/', controller.listMedia);
router.get('/:id', controller.getMediaFile);
router.delete('/:id', controller.deleteMedia);

module.exports = router;
