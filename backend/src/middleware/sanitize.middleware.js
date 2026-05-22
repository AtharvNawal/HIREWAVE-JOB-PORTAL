const blockedKey = /^\$|\./;

const sanitizeString = (value) => value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/[<>]/g, '');

const sanitizeObject = (value) => {
    if (Array.isArray(value)) {
        return value.map(sanitizeObject);
    }

    if (value && typeof value === 'object') {
        return Object.keys(value).reduce((safe, key) => {
            if (!blockedKey.test(key)) {
                safe[key] = sanitizeObject(value[key]);
            }
            return safe;
        }, {});
    }

    if (typeof value === 'string') {
        return sanitizeString(value);
    }

    return value;
};

const sanitizeRequest = (req, res, next) => {
    req.body = sanitizeObject(req.body);
    req.params = sanitizeObject(req.params);
    next();
};

module.exports = sanitizeRequest;
