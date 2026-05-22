const mongoose = require('mongoose');

const mediaAssetSchema = new mongoose.Schema({
    ownerUser: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    role: {
        type: String,
        enum: ['seeker', 'recruiter'],
        required: true,
        index: true
    },
    kind: {
        type: String,
        enum: ['profilePicture', 'companyLogo'],
        required: true,
        index: true
    },
    fileName: String,
    mimeType: String,
    fileSize: Number,
    fileData: Buffer,
    dataUrl: String
}, {
    timestamps: true,
    collection: 'media_assets'
});

mediaAssetSchema.index({ ownerUser: 1, role: 1, kind: 1 }, { unique: true });

const MediaAsset = mongoose.model('MediaAsset', mediaAssetSchema);
module.exports = MediaAsset;