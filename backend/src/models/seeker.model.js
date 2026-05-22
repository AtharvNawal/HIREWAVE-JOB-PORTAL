const mongoose = require('mongoose');

const seekerProfileSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    fullName: { type: String, required: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, required: true },
    dob: { type: Date },
    gender: { type: String, enum: ['Male', 'Female', 'Other', 'Prefer not to say'] },
    profilePicture: { type: String },
    
    // Address
    address: { type: String },
    city: { type: String },
    state: { type: String },
    country: { type: String },

    // Education
    education: {
        tenthPercentage: { type: Number },
        twelfthPercentage: { type: Number },
        collegeGPA: { type: Number },
        hasHigherDegree: { type: Boolean, default: false },
        higherDegree: { 
            type: String, 
            enum: ['PhD', 'M.Tech', 'MBA', 'MCA', 'Others', null] 
        }
    },

    // Professional Info
    skills: [{ type: String }],
    certifications: [{ type: String }],
    
    // Links
    urls: {
        linkedin: { type: String },
        github: { type: String },
        portfolio: { type: String }
    },
    
    // Embedded Arrays for Complex structures
    experience: [{
        company: String,
        role: String,
        startDate: Date,
        endDate: Date,
        description: String
    }],
    projects: [{
        title: String,
        link: String,
        description: String
    }],

    // System related
    resumeUrl: { type: String },
    profilePictureAsset: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'MediaAsset'
    },
    resumeData: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ResumeData'
    },
    parsedResumeData: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ResumeData'
    },
    
    // Preferences
    preferences: {
        jobRoles: [{ type: String }],
        locations: [{ type: String }], // 'Remote', 'Mumbai', etc.
        currentStatus: { 
            type: String, 
            enum: ['Actively Looking', 'Open to Offers', 'Not Looking'] 
        }
    },
    savedJobs: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Job'
    }],
    recentlyViewedJobs: [{
        job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
        viewedAt: { type: Date, default: Date.now }
    }]
}, {
    timestamps: true
});

// Indexing for faster searching
seekerProfileSchema.index({ 'skills': 1 });
seekerProfileSchema.index({ 'preferences.locations': 1 });
seekerProfileSchema.index({ 'preferences.jobRoles': 1 });

const SeekerProfile = mongoose.model('SeekerProfile', seekerProfileSchema);
module.exports = SeekerProfile;
