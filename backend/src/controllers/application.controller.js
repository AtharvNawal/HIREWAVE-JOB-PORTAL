const Application = require('../models/application.model');
const Job = require('../models/job.model');
const SeekerProfile = require('../models/seeker.model');
const RecruiterProfile = require('../models/recruiter.model');
const ResumeData = require('../models/resumeData.model');
const { parseResume } = require('../parsers/resumeParser');
const { createNotification } = require('../services/notification.service');
const { sendWhatsAppMessage } = require('../notifications/whatsapp.service');

// ==========================================
// 1. SEEKER - Apply for Job
// ==========================================
exports.applyJob = async (req, res, next) => {
    try {
        const jobId = req.params.jobId;
        const userId = req.user.id;
        
        // 1. Get Seeker Profile (Ensure they completed it)
        const seekerProfile = await SeekerProfile.findOne({ user: userId });
        if (!seekerProfile) {
            return res.status(403).json({ status: 'fail', message: 'You must complete your profile before applying to jobs. This setup takes under a minute!' });
        }
        
        // 2. Ensure Job Exists and is Active
        const job = await Job.findById(jobId);
        if (!job) {
            return res.status(404).json({ status: 'fail', message: 'Job not found' });
        }
        if (job.status !== 'Active') {
            return res.status(400).json({ status: 'fail', message: 'This job is no longer accepting applications' });
        }
        
        // 3. Check if already applied
        const existingApplication = await Application.findOne({ applicant: seekerProfile._id, job: jobId });
        if (existingApplication) {
            return res.status(400).json({ status: 'fail', message: 'You have already applied for this job' });
        }

        let resumeDataId = seekerProfile.resumeData || seekerProfile.parsedResumeData;
        let resumeUrlAtTimeOfApplication = seekerProfile.resumeUrl || 'Standard Profile Used';

        if (req.file) {
            const extractedData = await parseResume(req.file.buffer, req.file.mimetype);
            const normalized = extractedData.extracted || extractedData;
            const uploadedResume = await ResumeData.create({
                seeker: seekerProfile._id,
                fileName: req.file.originalname,
                mimeType: req.file.mimetype,
                fileData: req.file.buffer,
                fileSize: req.file.size,
                rawText: extractedData.rawText,
                extracted: normalized
            });
            resumeDataId = uploadedResume._id;
            resumeUrlAtTimeOfApplication = uploadedResume.fileName;
        }

        // 4. Create Application
        const application = await Application.create({
            job: jobId,
            applicant: seekerProfile._id,
            recruiter: job.recruiter, // Assign directly to the Recruiter owning the job
            resumeUrlAtTimeOfApplication,
            ...(resumeDataId ? { resumeData: resumeDataId } : {})
        });
        
        // 5. Increment job applicants count atomically
        job.applicantsCount += 1;
        await job.save();

        // 6. Real-Time Socket.IO Notification to Recruiter
        const io = req.app.get('io');
        if (io) {
            // Get the User ID bound to that Recruiter Profile for targeted room emission
            const recruiterProfileObj = await RecruiterProfile.findById(job.recruiter);
            if (recruiterProfileObj) {
                const recruiterUserId = recruiterProfileObj.user.toString();
                // Emit event strictly to that recruiter's private Socket room
                io.to(recruiterUserId).emit('new_application', {
                    applicationId: application._id,
                    jobId: job._id,
                    message: `New application received for ${job.title}`,
                    applicantName: seekerProfile.fullName,
                    jobTitle: job.title,
                    timestamp: new Date().toISOString()
                });
            }
        }

        const recruiterProfileObj = await RecruiterProfile.findById(job.recruiter);
        if (recruiterProfileObj) {
            await createNotification({
                io,
                recipient: recruiterProfileObj.user,
                title: 'New application received',
                message: `${seekerProfile.fullName} applied for ${job.title}.`,
                type: 'application',
                metadata: { applicationId: application._id, jobId: job._id }
            });
        }

        await createNotification({
            io,
            recipient: req.user._id,
            title: 'Application submitted',
            message: `You successfully applied for ${job.title}.`,
            type: 'application',
            metadata: { applicationId: application._id, jobId: job._id }
        });

        await sendWhatsAppMessage({
            to: seekerProfile.phone,
            template: 'application_submitted',
            body: `Your HireWave application for ${job.title} has been submitted.`
        });

        res.status(201).json({
            status: 'success',
            message: 'Successfully applied for the job in one click!',
            data: { application }
        });
    } catch (error) {
        next(error);
    }
};

// ==========================================
// 2. RECRUITER - Get All Applicants for a Job 
// ==========================================
exports.getJobApplicants = async (req, res, next) => {
    try {
        const { jobId } = req.params;
        const userId = req.user.id;

        // Verify ownership
        const recruiterProfile = await RecruiterProfile.findOne({ user: userId });
        if (!recruiterProfile) {
            return res.status(403).json({ status: 'fail', message: 'Recruiter profile not found.' });
        }

        const job = await Job.findById(jobId);
        if (!job || job.recruiter.toString() !== recruiterProfile._id.toString()) {
            return res.status(403).json({ status: 'fail', message: 'You are not authorized to view applicants for this job.' });
        }

        const filter = { job: jobId };
        if (req.query.status) filter.status = req.query.status;

        const applications = await Application.find(filter)
            .populate('applicant') // Populate seeker profile details
            .populate('resumeData')
            .sort('-createdAt');

        res.status(200).json({
            status: 'success',
            results: applications.length,
            data: { applications, job }
        });
    } catch (error) {
        next(error);
    }
};

// ==========================================
// 3b. RECRUITER - View Applicant Resume File
// ==========================================
exports.viewApplicantResume = async (req, res, next) => {
    try {
        const { applicationId } = req.params;
        const userId = req.user.id;

        const recruiterProfile = await RecruiterProfile.findOne({ user: userId });
        const application = await Application.findById(applicationId)
            .populate('resumeData')
            .populate('job');

        if (!recruiterProfile || !application || application.recruiter.toString() !== recruiterProfile._id.toString()) {
            return res.status(403).json({ status: 'fail', message: 'Unauthorized or application not found.' });
        }

        const resumeData = application.resumeData;
        if (!resumeData || !resumeData.fileData) {
            return res.status(404).json({ status: 'fail', message: 'No resume file is attached to this application.' });
        }

        res.setHeader('Content-Type', resumeData.mimeType || 'application/octet-stream');
        res.setHeader('Content-Disposition', `inline; filename="${resumeData.fileName || 'resume'}"`);
        return res.send(Buffer.from(resumeData.fileData));
    } catch (error) {
        next(error);
    }
};

// ==========================================
// 3. RECRUITER - Update Application Status
// ==========================================
exports.updateApplicationStatus = async (req, res, next) => {
    try {
        const { applicationId } = req.params;
        const { status } = req.body;
        const userId = req.user.id;

        const recruiterProfile = await RecruiterProfile.findOne({ user: userId });
        const application = await Application.findById(applicationId);

        if (!recruiterProfile || !application || application.recruiter.toString() !== recruiterProfile._id.toString()) {
            return res.status(403).json({ status: 'fail', message: 'Unauthorized or application not found.' });
        }

        const allowedStatuses = ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Interviewed', 'Hired', 'Rejected'];
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ status: 'fail', message: 'Invalid application status.' });
        }

        application.status = status;
        await application.save();
        await application.populate('applicant job');

        const seekerProfile = await SeekerProfile.findById(application.applicant);
        const io = req.app.get('io');
        if (seekerProfile) {
            await createNotification({
                io,
                recipient: seekerProfile.user,
                title: 'Application status updated',
                message: `Your application for ${application.job?.title || 'a job'} is now ${status}.`,
                type: status === 'Interview Scheduled' ? 'interview' : 'status',
                metadata: { applicationId: application._id, status }
            });

            if (['Shortlisted', 'Rejected', 'Interview Scheduled'].includes(status)) {
                await sendWhatsAppMessage({
                    to: seekerProfile.phone,
                    template: `application_${status.toLowerCase().replace(/\s+/g, '_')}`,
                    body: `Your HireWave application status is now ${status}.`
                });
            }

            if (io) {
                io.to(seekerProfile.user.toString()).emit('application:status', {
                    applicationId: application._id,
                    status,
                    jobTitle: application.job?.title
                });
            }
        }

        if (io) {
            io.to(userId.toString()).emit('application:updated', {
                applicationId: application._id,
                status
            });
        }

        res.status(200).json({
            status: 'success',
            message: 'Applicant status updated',
            data: { application }
        });
    } catch (error) {
        next(error);
    }
};

// ==========================================
// 4. SEEKER - Get Their Own Applications
// ==========================================
exports.getMyApplications = async (req, res, next) => {
    try {
        const seekerProfile = await SeekerProfile.findOne({ user: req.user.id });
        if (!seekerProfile) return res.status(404).json({ status: 'fail', message: 'Profile not found' });

        const applications = await Application.find({ applicant: seekerProfile._id })
            .populate({
                path: 'job',
                select: 'title location jobType compensationAmount compensationPeriod salary stipend recruiter',
                populate: { path: 'recruiter', select: 'companyName' }
            })
            .sort('-createdAt');

        res.status(200).json({
            status: 'success',
            results: applications.length,
            data: { applications }
        });
    } catch (error) {
        next(error);
    }
};
