const express = require('express');
const savedJobController = require('../controllers/savedJob.controller');
const authMiddleware = require('../middleware/auth.middleware');

const router = express.Router();
router.use(authMiddleware.protect);

router.get('/', savedJobController.getSavedJobs);
router.post('/', savedJobController.saveJob);
router.delete('/:id', savedJobController.removeSavedJob);

module.exports = router;
