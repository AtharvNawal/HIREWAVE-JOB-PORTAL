const express = require('express');
const applicationController = require('../controllers/application.controller');
const authMiddleware = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

const router = express.Router({ mergeParams: true }); 
// mergeParams allows getting req.params.jobId passed correctly from a parent router if nested

router.use(authMiddleware.protect);

// Apply for a job
router.post('/jobs/:jobId/apply', authMiddleware.restrictTo('seeker'), upload.single('resume'), applicationController.applyJob);

// Seeker views their own applications
router.get('/me', authMiddleware.restrictTo('seeker'), applicationController.getMyApplications);

// Recruiter views applicants for a specific job
router.get('/jobs/:jobId', authMiddleware.restrictTo('recruiter'), applicationController.getJobApplicants);

// Recruiter updates application status
router.patch('/:applicationId/status', authMiddleware.restrictTo('recruiter'), applicationController.updateApplicationStatus);

// Recruiter views a resume file for an application
router.get('/:applicationId/resume', authMiddleware.restrictTo('recruiter'), applicationController.viewApplicantResume);

module.exports = router;