const inrFormatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

const detectPeriodFromText = (text) => {
    const value = String(text || '').toLowerCase();
    if (!value) return null;
    if (/(month|monthly|\/mo|p\.m\.?|\bpm\b)/i.test(value)) return 'Monthly';
    if (/(year|yearly|annual|annum|\/yr|p\.a\.?|\bpa\b|lpa|ctc)/i.test(value)) return 'Yearly';
    return null;
};

const parseLegacyAmount = (raw) => {
    if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return Math.round(raw);

    const value = String(raw || '').toLowerCase().replace(/,/g, '').replace(/₹/g, '').trim();
    if (!value) return null;

    const match = value.match(/(\d+(?:\.\d+)?)/);
    if (!match) return null;

    let amount = Number(match[1]);
    if (!Number.isFinite(amount) || amount <= 0) return null;

    if (/(lakh|lac|lpa|lpm)\b/i.test(value)) amount *= 100000;
    else if (/\bk\b/i.test(value)) amount *= 1000;

    return Math.round(amount);
};

const inferPeriod = (job, fallbackText) => {
    if (job?.compensationPeriod === 'Monthly' || job?.compensationPeriod === 'Yearly') {
        return job.compensationPeriod;
    }

    const detected = detectPeriodFromText(fallbackText);
    if (detected) return detected;

    const isInternship = ['Internship', 'Apprenticeship'].includes(job?.jobType);
    return isInternship ? 'Monthly' : 'Yearly';
};

export const getCompensationInfo = (job) => {
    const fallbackText = job?.salary || job?.stipend || '';
    const amount = parseLegacyAmount(job?.compensationAmount) || parseLegacyAmount(fallbackText);
    const period = inferPeriod(job, fallbackText);

    return {
        amount,
        period,
        hasAmount: Number.isFinite(amount) && amount > 0
    };
};

export const formatCompensation = (job, options = {}) => {
    const { compact = false } = options;
    const { amount, period, hasAmount } = getCompensationInfo(job);

    if (!hasAmount) return 'Not disclosed';

    const suffix = compact
        ? (period === 'Monthly' ? ' p.m.' : ' p.a.')
        : (period === 'Monthly' ? '/month' : '/year');

    return `${inrFormatter.format(amount)}${suffix}`;
};
