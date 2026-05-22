const User = require('../models/user.model');
const jwt = require('jsonwebtoken');
const RecruiterProfile = require('../models/recruiter.model');
const { saveMediaAsset } = require('../services/mediaAsset.service');
const { createSendToken, hashToken, signAccessToken, cookieOptions } = require('../utilities/jwt.utils');
const { createNotification } = require('../services/notification.service');
const { sendWhatsAppMessage } = require('../notifications/whatsapp.service');

exports.register = async (req, res, next) => {
    try {
        const { email, password, role, name, hrName, companyName, companyPhone, companyWebsite, companyDescription, companySize } = req.body;

        if (!email || !password || !role) {
            return res.status(400).json({ status: 'fail', message: 'Please provide email, password and role.' });
        }

        // Check if user exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ status: 'fail', message: 'Email already in use.' });
        }

        if (role === 'recruiter') {
            const missingFields = [];
            if (!hrName && !name) missingFields.push('HR name');
            if (!companyName) missingFields.push('Company name');
            if (!companyPhone) missingFields.push('Company phone');
            if (!companyWebsite) missingFields.push('Company website');
            if (!companyDescription) missingFields.push('Company description');
            if (!companySize) missingFields.push('Company size');
            if (!req.file || !req.file.buffer) missingFields.push('Company logo');

            if (missingFields.length) {
                return res.status(400).json({
                    status: 'fail',
                    message: `Recruiter registration requires: ${missingFields.join(', ')}.`
                });
            }
        }

        const newUser = await User.create({
            name: name || hrName,
            email,
            password,
            role
        });

        if (role === 'recruiter') {
            const companyLogo = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
            const companyLogoAsset = await saveMediaAsset({
                ownerUser: newUser._id,
                role: 'recruiter',
                kind: 'companyLogo',
                fileName: req.file.originalname,
                mimeType: req.file.mimetype,
                fileSize: req.file.size,
                fileBuffer: req.file.buffer,
                dataUrl: companyLogo
            });

            await RecruiterProfile.create({
                user: newUser._id,
                hrName: hrName || name || 'Recruiter',
                hrEmail: email,
                companyName: companyName || 'ExpertPLM Hiring Partner',
                companyPhone,
                companyWebsite,
                companyDescription,
                companySize,
                companyLogo,
                companyLogoAsset: companyLogoAsset?._id
            });
            newUser.isProfileComplete = true;
        }

        await createNotification({
            io: req.app.get('io'),
            recipient: newUser._id,
            title: 'Welcome to HireWave',
            message: role === 'seeker'
                ? 'Your HireWave account is ready. Complete your profile to start quick applying.'
                : 'Your recruiter account is ready. You can publish your first job now.',
            type: 'account'
        });

        await sendWhatsAppMessage({
            to: companyPhone,
            template: 'account_created',
            body: 'Your HireWave account was created successfully.'
        });

        await createSendToken(newUser, 201, req, res);
    } catch (err) {
        next(err);
    }
};

exports.login = async (req, res, next) => {
    try {
        const { email, password, role } = req.body;

        // 1) Check if email and password exist
        if (!email || !password || !role) {
            return res.status(400).json({ status: 'fail', message: 'Please provide email, password and role to login.' });
        }

        // 2) Check if user exists && password is correct
        const user = await User.findOne({ email, role }).select('+password');

        if (!user || !(await user.comparePassword(password, user.password))) {
            return res.status(401).json({ status: 'fail', message: 'Incorrect email or password for this role.' });
        }

        // 3) If everything is ok, send token to client
        await createSendToken(user, 200, req, res);
    } catch (err) {
        next(err);
    }
};

exports.refresh = async (req, res, next) => {
    try {
        const refreshToken = req.cookies?.hirewave_refresh;
        if (!refreshToken) {
            return res.status(401).json({ status: 'fail', message: 'Refresh token missing.' });
        }

        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('+refreshTokenHash');

        if (!user || user.refreshTokenHash !== hashToken(refreshToken)) {
            return res.status(401).json({ status: 'fail', message: 'Invalid refresh token.' });
        }

        const token = signAccessToken(user);
        user.refreshTokenHash = undefined;

        res.status(200).json({
            status: 'success',
            token,
            data: { user }
        });
    } catch (error) {
        next(error);
    }
};

exports.logout = (req, res) => {
    res.clearCookie('hirewave_refresh', cookieOptions());
    res.status(200).json({ status: 'success' });
};
