const SavedJob = require('../models/savedJob.model');
const SeekerProfile = require('../models/seeker.model');

exports.getSavedJobs = async (req, res, next) => {
    try {
        const seeker = await SeekerProfile.findOne({ user: req.user.id });
        if (!seeker) return res.status(404).json({ status: 'fail', message: 'Profile not found' });

        const saved = await SavedJob.find({ seeker: seeker._id }).populate('job').sort('-createdAt');
        res.status(200).json({ status: 'success', results: saved.length, data: { saved } });
    } catch (error) { next(error); }
};

exports.saveJob = async (req, res, next) => {
    try {
        const jobId = req.body.jobId;
        if (!jobId) return res.status(400).json({ status: 'fail', message: 'jobId required' });

        const seeker = await SeekerProfile.findOne({ user: req.user.id });
        if (!seeker) return res.status(404).json({ status: 'fail', message: 'Profile not found' });

        const existing = await SavedJob.findOne({ seeker: seeker._id, job: jobId });
        if (existing) return res.status(200).json({ status: 'success', message: 'Job already saved', data: { saved: existing } });

        const saved = await SavedJob.create({ seeker: seeker._id, job: jobId });
        res.status(201).json({ status: 'success', message: 'Job saved', data: { saved } });
    } catch (error) { next(error); }
};

exports.removeSavedJob = async (req, res, next) => {
    try {
        const id = req.params.id;
        const seeker = await SeekerProfile.findOne({ user: req.user.id });
        if (!seeker) return res.status(404).json({ status: 'fail', message: 'Profile not found' });

        const removed = await SavedJob.findOneAndDelete({ _id: id, seeker: seeker._id });
        if (!removed) return res.status(404).json({ status: 'fail', message: 'Saved job not found' });

        res.status(200).json({ status: 'success', message: 'Saved job removed' });
    } catch (error) { next(error); }
};
