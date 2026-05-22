const mongoose = require('mongoose');

const resumeAnalysisSchema = new mongoose.Schema({
    seeker: { type: mongoose.Schema.Types.ObjectId, ref: 'SeekerProfile', required: true, index: true },
    resumeData: { type: mongoose.Schema.Types.ObjectId, ref: 'ResumeData' },
    status: { type: String, enum: ['pending', 'complete', 'failed'], default: 'pending' },
    atsScore: { type: Number, min: 0, max: 100 },
    skills: [{ type: String }],
    missingSkills: [{ type: String }],
    suggestions: [{ type: String }],
    rawText: { type: String },
    aiResponse: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

module.exports = mongoose.model('ResumeAnalysis', resumeAnalysisSchema);
