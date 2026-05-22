const mongoose = require('mongoose');

const jobMatchSchema = new mongoose.Schema({
    seeker: { type: mongoose.Schema.Types.ObjectId, ref: 'SeekerProfile', required: true, index: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
    score: { type: Number, min: 0, max: 100, required: true },
    reasons: [{ reason: String, weight: Number }],
    computedAt: { type: Date, default: Date.now }
}, { timestamps: true });

jobMatchSchema.index({ seeker: 1, job: 1 }, { unique: true });

module.exports = mongoose.model('JobMatch', jobMatchSchema);
