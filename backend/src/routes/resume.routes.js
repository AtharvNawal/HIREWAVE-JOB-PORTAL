const express = require('express');
const resumeController = require('../controllers/resumeAnalysis.controller');
const authMiddleware = require('../middleware/auth.middleware');

const router = express.Router();
router.use(authMiddleware.protect);

router.post('/analyze', resumeController.triggerAnalysis);
router.get('/:id', resumeController.getAnalysis);

module.exports = router;
