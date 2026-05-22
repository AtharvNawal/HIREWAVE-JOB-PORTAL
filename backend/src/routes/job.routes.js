const express = require('express');
const jobController = require('../controllers/job.controller');
const authMiddleware = require('../middleware/auth.middleware');

const router = express.Router();

// Require authentication for job browsing and details
router.get('/', authMiddleware.protect, jobController.getAllJobs);
router.get('/me', authMiddleware.protect, authMiddleware.restrictTo('recruiter'), jobController.getRecruiterJobs);
router.get('/:jobId', authMiddleware.protect, jobController.getJob);

// Protected routes
router.use(authMiddleware.protect);

// Recruiter specific routes
router.post('/', authMiddleware.restrictTo('recruiter'), jobController.createJob);
router.put('/:jobId', authMiddleware.restrictTo('recruiter'), jobController.updateJob);
router.patch('/:jobId/status', authMiddleware.restrictTo('recruiter'), jobController.updateJobStatus);
router.delete('/:jobId', authMiddleware.restrictTo('recruiter'), jobController.deleteJob);

module.exports = router;
