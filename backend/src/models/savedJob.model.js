const mongoose = require('mongoose');

const savedJobSchema = new mongoose.Schema({
    seeker: { type: mongoose.Schema.Types.ObjectId, ref: 'SeekerProfile', required: true, index: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
    collectionName: { type: String, default: 'Default' },
}, { timestamps: true });

savedJobSchema.index({ seeker: 1, job: 1 }, { unique: true });

module.exports = mongoose.model('SavedJob', savedJobSchema);
