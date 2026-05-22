const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
    recruiter: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'RecruiterProfile',
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true
    },
    requirements: {
        type: String, // Or array of strings for bullet points
        required: true
    },
    skills: [{
        type: String,
        required: true
    }],
    experienceRequired: {
        type: String // e.g., '0-2 Years', '3-5 Years'
    },
    numberOfOpenings: {
        type: Number,
        default: 1
    },
    jobType: {
        type: String,
        enum: ['Internship', 'Apprenticeship', 'Full-Time', 'Part-Time', 'Remote', 'Hybrid', 'On-site'],
        required: true
    },
    location: {
        type: String // Can be specific string or 'Remote'
    },
    compensationAmount: {
        type: Number,
        min: 0
    },
    compensationPeriod: {
        type: String,
        enum: ['Monthly', 'Yearly'],
        default: 'Yearly'
    },
    salary: {
        type: String // Legacy salary field kept for backward compatibility
    },
    stipend: {
        type: String // Legacy stipend field kept for backward compatibility
    },
    applicationDeadline: {
        type: Date
    },
    hiringWorkflow: [{
        // Custom workflow steps (e.g., 'Round 1: Aptitude', 'Round 2: Technical')
        stepName: String,
        description: String
        ,assignedTo: String
    }],
    status: {
        type: String,
        enum: ['Active', 'Paused', 'Closed'],
        default: 'Active'
    },
    applicantsCount: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

// Compound indexing for advanced filtering and search
jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ skills: 1 });
jobSchema.index({ jobType: 1 });
jobSchema.index({ title: 'text', description: 'text' });

const Job = mongoose.model('Job', jobSchema);
module.exports = Job;