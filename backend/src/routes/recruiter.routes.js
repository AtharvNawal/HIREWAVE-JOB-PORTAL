const express = require('express');
const recruiterController = require('../controllers/recruiter.controller');
const authMiddleware = require('../middleware/auth.middleware');

const router = express.Router();

router.use(authMiddleware.protect);
router.use(authMiddleware.restrictTo('recruiter'));

router.post('/profile', recruiterController.updateProfile);
router.put('/profile', recruiterController.updateProfile);
router.get('/profile', recruiterController.getProfile);
router.get('/analytics', recruiterController.getDashboardAnalytics);

module.exports = router;
