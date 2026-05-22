const RecruiterProfile = require('../models/recruiter.model');
const Job = require('../models/job.model');
const Application = require('../models/application.model');

// Update or Create Recruiter Profile
exports.updateProfile = async (req, res, next) => {
    try {
        const userId = req.user.id;
        
        const updatedProfile = await RecruiterProfile.findOneAndUpdate(
            { user: userId },
            { user: userId, ...req.body }, 
            { new: true, upsert: true, runValidators: true }
        );

        req.user.isProfileComplete = true;
        await req.user.save({ validateBeforeSave: false });

        res.status(200).json({
            status: 'success',
            data: { profile: updatedProfile }
        });
    } catch (err) {
        next(err);
    }
};

// Analytics for Dashboard
exports.getDashboardAnalytics = async (req, res, next) => {
    try {
        const profile = await RecruiterProfile.findOne({ user: req.user.id });
        if (!profile) return res.status(403).json({ status: 'fail', message: 'Profile not found' });

        const [totalJobs, activeJobs, statusCounts, recentApplications, totalApplicants] = await Promise.all([
            Job.countDocuments({ recruiter: profile._id }),
            Job.countDocuments({ recruiter: profile._id, status: 'Active' }),
            Application.aggregate([
                { $match: { recruiter: profile._id } },
                { $group: { _id: '$status', count: { $sum: 1 } } }
            ]),
            Application.find({ recruiter: profile._id })
                .populate('applicant', 'fullName skills city state phone email')
                .populate('job', 'title')
                .sort('-createdAt')
                .limit(8),
            Application.countDocuments({ recruiter: profile._id })
        ]);

        const funnel = {
            totalApplicants,
            newApplicants: 0,
            shortlisted: 0,
            rejected: 0,
            interviewed: 0,
            hired: 0
        };

        statusCounts.forEach((item) => {
            if (item._id === 'Applied') funnel.newApplicants = item.count;
            if (item._id === 'Shortlisted') funnel.shortlisted = item.count;
            if (['Interview Scheduled', 'Interviewed'].includes(item._id)) funnel.interviewed += item.count;
            if (item._id === 'Rejected') funnel.rejected = item.count;
            if (item._id === 'Hired') funnel.hired = item.count;
        });
        
        res.status(200).json({
            status: 'success',
            data: {
                totalJobs,
                activeJobs,
                totalApplicants,
                funnel,
                recentApplications,
                profile
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.getProfile = async (req, res, next) => {
    try {
        const profile = await RecruiterProfile.findOne({ user: req.user.id })
            .populate({ path: 'companyLogoAsset', select: 'dataUrl fileName mimeType' });
        if (!profile) return res.status(404).json({ status: 'fail', message: 'Profile not found' });
        res.status(200).json({ status: 'success', data: { profile } });
    } catch (error) {
        next(error);
    }
};
