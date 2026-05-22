const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const signAccessToken = (user) => {
    return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '15m'
    });
};

const signRefreshToken = (user) => {
    return jwt.sign({ id: user._id }, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d'
    });
};

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const cookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
});

const createSendToken = async (user, statusCode, req, res) => {
    const token = signAccessToken(user);
    const refreshToken = signRefreshToken(user);

    user.refreshTokenHash = hashToken(refreshToken);
    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    user.password = undefined;
    user.refreshTokenHash = undefined;

    res.cookie('hirewave_refresh', refreshToken, cookieOptions());

    res.status(statusCode).json({
        status: 'success',
        token,
        data: {
            user
        }
    });
};

module.exports = {
    signAccessToken,
    signRefreshToken,
    hashToken,
    cookieOptions,
    createSendToken
};
