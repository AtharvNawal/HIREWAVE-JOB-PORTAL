const multer = require('multer');

// Configure multer memory storage to hold the file in a buffer
// This is optimal for PDF parsing without saving to disk first
const storage = multer.memoryStorage();

// File filter for validating format (PDF/DOC)
const fileFilter = (req, file, cb) => {
    // accept pdf files
    if (file.mimetype === 'application/pdf' || file.mimetype === 'application/msword' || file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        cb(null, true);
    } else {
        cb(new Error('Invalid file format. Only PDF and DOC files are allowed.'), false);
    }
};

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    fileFilter: fileFilter
});

module.exports = upload;