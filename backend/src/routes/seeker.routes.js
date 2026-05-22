const express = require('express');
const seekerController = require('../controllers/seeker.controller');
const authMiddleware = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

const router = express.Router();

// All Seeker routes should be protected and restricted to 'seeker' role
router.use(authMiddleware.protect);
router.use(authMiddleware.restrictTo('seeker'));

// Auto-parse Resume 
router.post('/parse-resume', upload.single('resume'), seekerController.uploadAndParseResume);

// Setup Profile
router.post('/profile', seekerController.updateProfile);
router.put('/profile', seekerController.updateProfile);
router.get('/profile', seekerController.getProfile);
router.get('/dashboard', seekerController.getDashboard);
router.patch('/saved-jobs/:jobId', seekerController.toggleSavedJob);

module.exports = router;
