const mongoose = require('mongoose');

const resumeDataSchema = new mongoose.Schema({
    seeker: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SeekerProfile',
        index: true
    },
    fileName: String,
    mimeType: String,
    fileData: Buffer,
    fileSize: Number,
    rawText: String,
    extracted: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true,
    collection: 'seeker_resumes'
});

resumeDataSchema.index({ 'extracted.skills': 1 });
resumeDataSchema.index({ createdAt: -1 });

const ResumeData = mongoose.model('ResumeData', resumeDataSchema);
module.exports = ResumeData;
