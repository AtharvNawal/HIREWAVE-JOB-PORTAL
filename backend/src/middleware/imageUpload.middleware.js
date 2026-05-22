const multer = require('multer');

const storage = multer.memoryStorage();

const imageFilter = (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Invalid image format. Allowed: jpeg, png, webp, svg'), false);
};

const uploadImage = multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
    fileFilter: imageFilter
});

module.exports = uploadImage;
