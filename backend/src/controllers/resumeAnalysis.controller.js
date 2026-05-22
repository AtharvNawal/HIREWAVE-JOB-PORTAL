const ResumeAnalysis = require('../models/resumeAnalysis.model');
const ResumeData = require('../models/resumeData.model');
const SeekerProfile = require('../models/seeker.model');
const { createNotification } = require('../services/notification.service');

// Create or trigger an analysis for a resume
exports.triggerAnalysis = async (req, res, next) => {
    try {
        const { resumeDataId, rawText } = req.body;
        const seeker = await SeekerProfile.findOne({ user: req.user.id });
        if (!seeker) return res.status(404).json({ status: 'fail', message: 'Profile not found' });

        const ra = await ResumeAnalysis.create({
            seeker: seeker._id,
            resumeData: resumeDataId || undefined,
            rawText: rawText || (resumeDataId ? undefined : ''),
            status: 'pending'
        });

        // NOTE: For now we just create a pending analysis. Background worker or
        // immediate AI call should process and update this document. We'll emit
        // a notification that analysis has been queued.
        const io = req.app.get('io');
        if (io) io.to(req.user.id).emit('resume:analysis:queued', { id: ra._id });

        await createNotification({ io, recipient: req.user._id, title: 'Resume analysis queued', message: 'Your resume analysis has been queued and will complete shortly.' });

        res.status(201).json({ status: 'success', message: 'Analysis queued', data: { analysisId: ra._id } });
    } catch (error) { next(error); }
};

exports.getAnalysis = async (req, res, next) => {
    try {
        const id = req.params.id;
        const analysis = await ResumeAnalysis.findById(id).populate('resumeData');
        if (!analysis) return res.status(404).json({ status: 'fail', message: 'Analysis not found' });
        // ensure owner
        if (analysis.seeker.toString() !== req.user.id && (await SeekerProfile.findOne({ user: req.user.id }))._id.toString() !== analysis.seeker.toString()) {
            return res.status(403).json({ status: 'fail', message: 'Not authorized' });
        }
        res.status(200).json({ status: 'success', data: { analysis } });
    } catch (error) { next(error); }
};
