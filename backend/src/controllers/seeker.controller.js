const SeekerProfile = require('../models/seeker.model');
const Application = require('../models/application.model');
const Job = require('../models/job.model');
const ResumeData = require('../models/resumeData.model');
const MediaAsset = require('../models/mediaAsset.model');
const { saveMediaAsset } = require('../services/mediaAsset.service');
const { parseResume } = require('../parsers/resumeParser');

/**
 * Handle Resume file upload, parse it directly from Buffer, and return extracted fields
 */
exports.uploadAndParseResume = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ status: 'fail', message: 'Please upload a file' });
        }

        try {
            const extractedData = await parseResume(req.file.buffer, req.file.mimetype);
            const normalized = extractedData.extracted || extractedData;

            // Attach resume to the seeker profile immediately when uploading from profile/dashboard
            const seekerProfile = await SeekerProfile.findOne({ user: req.user.id });

            const resumeData = await ResumeData.create({
                seeker: seekerProfile?._id,
                fileName: req.file.originalname,
                mimeType: req.file.mimetype,
                fileData: req.file.buffer,
                fileSize: req.file.size,
                rawText: extractedData.rawText,
                extracted: normalized
            });

            if (seekerProfile) {
                seekerProfile.resumeData = resumeData._id;
                seekerProfile.parsedResumeData = resumeData._id;
                await seekerProfile.save();
            }

            res.status(200).json({
                status: 'success',
                message: 'Resume parsed successfully',
                data: {
                    ...normalized,
                    rawText: extractedData.rawText,
                    resumeDataId: resumeData._id,
                    atsScore: normalized.atsScore || 0,
                    atsSummary: normalized.atsSummary || '',
                    atsImprovementTips: normalized.atsImprovementTips || [],
                    extracted: normalized
                }
            });
        } catch (parseErr) {
            // If parsing fails, still persist the uploaded file so recruiters can access it.
            console.error('[Resume Parser] parse failed - saving raw file only:', parseErr.message || parseErr);
            const seekerProfile = await SeekerProfile.findOne({ user: req.user.id });
            const resumeData = await ResumeData.create({
                seeker: seekerProfile?._id,
                fileName: req.file.originalname,
                mimeType: req.file.mimetype,
                fileData: req.file.buffer,
                fileSize: req.file.size,
                rawText: '',
                extracted: {}
            });

            if (seekerProfile) {
                seekerProfile.resumeData = resumeData._id;
                await seekerProfile.save();
            }

            return res.status(200).json({
                status: 'success',
                message: 'Resume uploaded but parsing failed',
                data: { resumeDataId: resumeData._id, extracted: {}, parseFailed: true }
            });
        }
    } catch (err) {
        next(err);
    }
};

/**
 * Save/Update Full Profile
 */
exports.updateProfile = async (req, res, next) => {
    try {
        // req.user comes from protect middleware
        const userId = req.user.id;

        const educationInput = req.body.education || {};
        const hasHigherDegree = Boolean(educationInput.hasHigherDegree);
        const higherDegree = typeof educationInput.higherDegree === 'string'
            ? educationInput.higherDegree.trim()
            : educationInput.higherDegree;

        // Strip empty parsedResumeData so Mongoose doesn't cast "" to ObjectId
        if (req.body.parsedResumeData !== undefined && !req.body.parsedResumeData) {
            delete req.body.parsedResumeData;
        }
        
        const payload = {
            ...req.body,
            email: req.body.email || req.user.email,
            education: {
                ...educationInput,
                hasHigherDegree,
                tenthPercentage: Number(req.body.education?.tenthPercentage) || undefined,
                twelfthPercentage: Number(req.body.education?.twelfthPercentage) || undefined,
                collegeGPA: Number(req.body.education?.collegeGPA) || undefined,
                ...(hasHigherDegree && higherDegree ? { higherDegree } : { higherDegree: undefined })
            }
        };

        if (!hasHigherDegree) {
            delete payload.education.higherDegree;
        }

        if (payload.education.higherDegree === '') {
            delete payload.education.higherDegree;
        }

        const profilePictureProvided = Object.prototype.hasOwnProperty.call(req.body, 'profilePicture');
        const profilePictureCleared = profilePictureProvided && !String(req.body.profilePicture || '').trim();

        if (!req.body.profilePicture) {
            delete payload.profilePicture;
        }

        if (profilePictureCleared) {
            payload.profilePicture = '';
            payload.profilePictureAsset = null;
        }

        if (req.body.parsedResumeData) {
            payload.resumeData = req.body.parsedResumeData;
        }

        const updatedProfile = await SeekerProfile.findOneAndUpdate(
            { user: userId },
            { 
               user: userId,
               ...payload
            }, 
            { new: true, upsert: true, runValidators: true }
        );

        if (req.body.profilePicture) {
            const profilePictureAsset = await saveMediaAsset({
                ownerUser: userId,
                role: 'seeker',
                kind: 'profilePicture',
                fileName: req.body.profilePictureName || 'profile-picture',
                mimeType: 'image/*',
                dataUrl: req.body.profilePicture
            });

            if (profilePictureAsset) {
                updatedProfile.profilePictureAsset = profilePictureAsset._id;
                await updatedProfile.save({ validateBeforeSave: false });
            }
        }

        if (profilePictureCleared) {
            await MediaAsset.deleteOne({ ownerUser: userId, role: 'seeker', kind: 'profilePicture' });
            updatedProfile.profilePicture = '';
            updatedProfile.profilePictureAsset = null;
            await updatedProfile.save({ validateBeforeSave: false });
        }

        if (req.body.parsedResumeData) {
            await ResumeData.findByIdAndUpdate(req.body.parsedResumeData, { seeker: updatedProfile._id });
        }

        // Mark user account as 'profile completed'
        req.user.isProfileComplete = true;
        await req.user.save({ validateBeforeSave: false });

        res.status(200).json({
            status: 'success',
            message: 'Profile completed successfully!',
            data: {
                profile: updatedProfile
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.getDashboard = async (req, res, next) => {
    try {
        const profile = await SeekerProfile.findOne({ user: req.user.id })
            .populate('savedJobs')
            .populate({ path: 'resumeData', select: '_id fileName mimeType createdAt extracted' });
        if (!profile) {
            return res.status(404).json({ status: 'fail', message: 'Profile not found' });
        }

        const applications = await Application.find({ applicant: profile._id }).populate({
            path: 'job',
            populate: { path: 'recruiter', select: 'companyName' }
        }).sort('-createdAt').limit(8);

        // Exclude jobs the user has already applied to from recommendations
        const appliedJobIds = applications.map((a) => a.job?._id).filter(Boolean);

        // Recommendation logic:
        // If the seeker has declared skills, only recommend jobs that match at least one of those skills.
        // If the seeker has no skills listed, fall back to previous relaxed matching (location/title).
        const baseFilter = {
            status: 'Active',
            _id: { $nin: appliedJobIds.length ? appliedJobIds : [] }
        };

        let recommendedQuery = { ...baseFilter };

        if (Array.isArray(profile.skills) && profile.skills.length) {
            recommendedQuery.skills = { $in: profile.skills };
        } else {
            recommendedQuery.$or = [
                { location: { $in: profile.preferences?.locations || [] } },
                { title: { $in: profile.preferences?.jobRoles || [] } }
            ];
        }

        const recommendedJobs = await Job.find(recommendedQuery)
            .populate('recruiter', 'companyName companyLogo')
            .sort('-createdAt')
            .limit(6);

        const storedResumeId = profile.resumeData?._id || profile.resumeData || profile.parsedResumeData;
        const latestResume = storedResumeId
            ? await ResumeData.findById(storedResumeId).select('createdAt fileName')
            : await ResumeData.findOne({ seeker: profile._id }).sort('-createdAt').select('createdAt fileName');

        const latestApplication = applications[0];
        const resumeIsReady = Boolean(profile.resumeUrl || profile.resumeData || profile.parsedResumeData || latestResume);

        const requiredFields = ['fullName', 'email', 'phone', 'city', 'state', 'country', 'skills', 'resumeUrl'];
        const completed = requiredFields.filter((field) => {
            const value = profile[field];
            return Array.isArray(value) ? value.length > 0 : Boolean(value);
        }).length;

        res.status(200).json({
            status: 'success',
            data: {
                profileCompletion: Math.round((completed / requiredFields.length) * 100),
                applications,
                savedJobs: profile.savedJobs,
                resumeStatus: resumeIsReady ? 'Ready' : 'Missing',
                resumeLastUpdatedAt: latestResume?.createdAt || profile.updatedAt,
                latestApplicationAt: latestApplication?.createdAt || null,
                recommendedJobs
            }
        });
    } catch (error) {
        next(error);
    }
};

exports.toggleSavedJob = async (req, res, next) => {
    try {
        const profile = await SeekerProfile.findOne({ user: req.user.id });
        if (!profile) return res.status(404).json({ status: 'fail', message: 'Profile not found' });

        const jobId = req.params.jobId;
        const alreadySaved = profile.savedJobs.some((id) => id.toString() === jobId);

        profile.savedJobs = alreadySaved
            ? profile.savedJobs.filter((id) => id.toString() !== jobId)
            : [...profile.savedJobs, jobId];

        await profile.save();

        res.status(200).json({
            status: 'success',
            message: alreadySaved ? 'Job removed from saved jobs.' : 'Job saved.',
            data: { saved: !alreadySaved, savedJobs: profile.savedJobs }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get Seeker Profile
 */
exports.getProfile = async (req, res, next) => {
    try {
        const profile = await SeekerProfile.findOne({ user: req.user.id })
            .populate({ path: 'resumeData', select: '_id fileName mimeType createdAt extracted' })
            .populate({ path: 'profilePictureAsset', select: 'dataUrl fileName mimeType' });
        if (!profile) {
            return res.status(404).json({ status: 'fail', message: 'Profile not found' });
        }
        res.status(200).json({
            status: 'success',
            data: { profile }
        });
    } catch (err) {
        next(err);
    }
};
