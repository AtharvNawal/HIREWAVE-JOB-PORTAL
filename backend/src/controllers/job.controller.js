const Job = require('../models/job.model');
const RecruiterProfile = require('../models/recruiter.model');
const SeekerProfile = require('../models/seeker.model');

const attachSavedFlag = async (req, jobs) => {
    if (req.user?.role !== 'seeker' || !Array.isArray(jobs) || jobs.length === 0) {
        return jobs;
    }

    const seekerProfile = await SeekerProfile.findOne({ user: req.user.id }).select('savedJobs');
    const savedIds = new Set((seekerProfile?.savedJobs || []).map((id) => id.toString()));

    return jobs.map((job) => {
        const jobObject = job.toObject ? job.toObject() : job;
        return {
            ...jobObject,
            isSaved: savedIds.has(jobObject._id.toString())
        };
    });
};

exports.createJob = async (req, res, next) => {
    try {
        // Ensure recruiter profile exists
        const recruiterProfile = await RecruiterProfile.findOne({ user: req.user.id });
        if (!recruiterProfile) {
            return res.status(403).json({ status: 'fail', message: 'Please complete your recruiter profile first' });
        }

        const newJob = await Job.create({
            ...req.body,
            recruiter: recruiterProfile._id
        });

        res.status(201).json({
            status: 'success',
            data: { job: newJob }
        });
    } catch (err) {
        next(err);
    }
};

exports.getAllJobs = async (req, res, next) => {
    try {
        const page = Math.max(Number(req.query.page) || 1, 1);
        const limit = Math.min(Number(req.query.limit) || 12, 50);
        const skip = (page - 1) * limit;
        const queryObj = { status: 'Active' };

        if (req.query.search) {
            queryObj.$text = { $search: req.query.search };
        }
        if (req.query.jobType) queryObj.jobType = req.query.jobType;
        if (req.query.location) queryObj.location = new RegExp(req.query.location, 'i');
        if (req.query.experience) queryObj.experienceRequired = new RegExp(req.query.experience, 'i');
        if (req.query.skills) {
            queryObj.skills = { $in: String(req.query.skills).split(',').map((skill) => new RegExp(skill.trim(), 'i')) };
        }

        const [jobs, total] = await Promise.all([
            Job.find(queryObj)
                .populate('recruiter', 'companyName companyWebsite companyDescription companyLogo')
                .sort(req.query.search ? { score: { $meta: 'textScore' } } : { createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Job.countDocuments(queryObj)
        ]);
        const jobsWithSavedFlag = await attachSavedFlag(req, jobs);

        res.status(200).json({
            status: 'success',
            results: jobsWithSavedFlag.length,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            },
            data: { jobs: jobsWithSavedFlag }
        });
    } catch (err) {
        next(err);
    }
};

exports.getJob = async (req, res, next) => {
    try {
        const job = await Job.findById(req.params.jobId).populate('recruiter', 'companyName companyWebsite companyDescription companySize companyLogo');
        if (!job) return res.status(404).json({ status: 'fail', message: 'Job not found' });

        const similarJobs = await Job.find({
            _id: { $ne: job._id },
            status: 'Active',
            $or: [
                { skills: { $in: job.skills } },
                { jobType: job.jobType },
                { location: job.location }
            ]
        }).populate('recruiter', 'companyName companyLogo').limit(4);
        const similarJobsWithSavedFlag = await attachSavedFlag(req, similarJobs);
        const jobWithSavedFlag = (await attachSavedFlag(req, [job]))[0];

        res.status(200).json({
            status: 'success',
            data: { job: jobWithSavedFlag, similarJobs: similarJobsWithSavedFlag }
        });
    } catch (err) {
        next(err);
    }
};

exports.getRecruiterJobs = async (req, res, next) => {
    try {
        const recruiterProfile = await RecruiterProfile.findOne({ user: req.user.id });
        if (!recruiterProfile) {
            return res.status(404).json({ status: 'fail', message: 'Recruiter profile not found' });
        }

        const jobs = await Job.find({ recruiter: recruiterProfile._id }).sort('-createdAt');

        res.status(200).json({
            status: 'success',
            results: jobs.length,
            data: { jobs }
        });
    } catch (err) {
        next(err);
    }
};

exports.updateJob = async (req, res, next) => {
    try {
        const recruiterProfile = await RecruiterProfile.findOne({ user: req.user.id });
        const job = await Job.findOneAndUpdate(
            { _id: req.params.jobId, recruiter: recruiterProfile?._id },
            req.body,
            { new: true, runValidators: true }
        );

        if (!job) return res.status(404).json({ status: 'fail', message: 'Job not found or unauthorized.' });

        res.status(200).json({
            status: 'success',
            message: 'Job updated successfully.',
            data: { job }
        });
    } catch (err) {
        next(err);
    }
};

exports.updateJobStatus = async (req, res, next) => {
    try {
        const recruiterProfile = await RecruiterProfile.findOne({ user: req.user.id });
        const { status } = req.body;
        const job = await Job.findOneAndUpdate(
            { _id: req.params.jobId, recruiter: recruiterProfile?._id },
            { status },
            { new: true, runValidators: true }
        );

        if (!job) return res.status(404).json({ status: 'fail', message: 'Job not found or unauthorized.' });

        res.status(200).json({
            status: 'success',
            message: `Job marked as ${status}.`,
            data: { job }
        });
    } catch (err) {
        next(err);
    }
};

exports.deleteJob = async (req, res, next) => {
    try {
        const recruiterProfile = await RecruiterProfile.findOne({ user: req.user.id });
        const job = await Job.findOneAndDelete({ _id: req.params.jobId, recruiter: recruiterProfile?._id });

        if (!job) return res.status(404).json({ status: 'fail', message: 'Job not found or unauthorized.' });

        res.status(204).json({ status: 'success', data: null });
    } catch (err) {
        next(err);
    }
};
