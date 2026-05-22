const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
    job: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Job',
        required: true
    },
    applicant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SeekerProfile', // Links directly to the profile
        required: true
    },
    recruiter: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'RecruiterProfile',
        required: true
    },
    status: {
        type: String,
        enum: ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Interviewed', 'Hired', 'Rejected'],
        default: 'Applied'
    },
    resumeUrlAtTimeOfApplication: {
        type: String, // Store specific resume used for this application
        required: true
    },
    resumeData: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ResumeData'
    },
    coverLetter: {
        type: String
    },
    notes: {
        type: String // Recruiter notes
    }
}, {
    timestamps: true
});

// Index to quickly fetch applications for a specific job or user
applicationSchema.index({ job: 1, applicant: 1 }, { unique: true }); // Prevent duplicate applications
applicationSchema.index({ recruiter: 1, status: 1 });
applicationSchema.index({ applicant: 1 });

const Application = mongoose.model('Application', applicationSchema);
module.exports = Application;
