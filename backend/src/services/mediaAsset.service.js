const MediaAsset = require('../models/mediaAsset.model');

const dataUrlPattern = /^data:([^;]+);base64,(.*)$/i;

const toBuffer = (input) => {
    if (!input) return null;

    if (Buffer.isBuffer(input)) {
        return input;
    }

    const value = String(input);
    const match = value.match(dataUrlPattern);
    if (!match) return null;

    return Buffer.from(match[2], 'base64');
};

exports.saveMediaAsset = async ({ ownerUser, role, kind, fileName, mimeType, fileSize, fileBuffer, dataUrl }) => {
    if (!ownerUser || !role || !kind) return null;

    const resolvedBuffer = toBuffer(fileBuffer || dataUrl);
    const resolvedDataUrl = dataUrl || (resolvedBuffer && mimeType ? `data:${mimeType};base64,${resolvedBuffer.toString('base64')}` : null);

    if (!resolvedBuffer && !resolvedDataUrl) return null;

    return MediaAsset.findOneAndUpdate(
        { ownerUser, role, kind },
        {
            ownerUser,
            role,
            kind,
            fileName,
            mimeType,
            fileSize,
            fileData: resolvedBuffer || undefined,
            dataUrl: resolvedDataUrl || undefined
        },
        { new: true, upsert: true, runValidators: true }
    );
};

exports.decodeDataUrl = (dataUrl) => toBuffer(dataUrl);