const mongoose = require('mongoose');

const recruiterProfileSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    hrName: {
        type: String,
        required: true
    },
    hrEmail: {
        type: String,
        // Often recruiters use a different contact email than their login
        required: true 
    },
    companyName: {
        type: String,
        required: true
    },
    companyPhone: {
        type: String
    },
    companyWebsite: {
        type: String
    },
    companyDescription: {
        type: String
    },
    companyLogo: {
        type: String,
        required: [true, 'Company logo is required']
    },
    companyLogoAsset: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'MediaAsset'
    },
    companySize: {
        type: String,
        enum: ['Startup (0–10)', 'Small (11–50)', 'Medium (51–200)', 'Large (201–1000)', 'Enterprise (1000+)']
    },
    isVerified: { // Admin verification for recruiters
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

const RecruiterProfile = mongoose.model('RecruiterProfile', recruiterProfileSchema);
module.exports = RecruiterProfile;