const Job = require('../models/job.model');
const ResumeAnalysis = require('../models/resumeAnalysis.model');
const SeekerProfile = require('../models/seeker.model');

const STOP_WORDS = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'you', 'are', 'was', 'were', 'will', 'have', 'has', 'had',
    'job', 'role', 'work', 'workable', 'candidate', 'candidates', 'experience', 'skills', 'skill', 'required', 'requirements',
    'responsibilities', 'responsibility', 'team', 'teamwork', 'projects', 'project', 'company', 'strong', 'good', 'ability',
    'must', 'should', 'preferred', 'plus', 'etc', 'using', 'use', 'used', 'based', 'including', 'including', 'years'
]);

const normalizeTokens = (text) => {
    const value = String(text || '').toLowerCase();
    return (value.match(/[a-z0-9+.#-]{2,}/g) || [])
        .map((token) => token.replace(/^[^a-z0-9+.#-]+|[^a-z0-9+.#-]+$/g, ''))
        .filter((token) => token && !STOP_WORDS.has(token));
};

const uniq = (items) => [...new Set(items.filter(Boolean))];

const normalizeAnalysisSource = (analysisDoc, resumeDoc) => {
    const extracted = resumeDoc?.extracted || {};
    const links = extracted.links || extracted.urls || {};

    return {
        skills: Array.isArray(analysisDoc?.skills) && analysisDoc.skills.length ? analysisDoc.skills : (Array.isArray(extracted.skills) ? extracted.skills : []),
        rawText: analysisDoc?.rawText || resumeDoc?.rawText || extracted.rawText || '',
        experience: Array.isArray(extracted.experience) ? extracted.experience : [],
        education: extracted.education || analysisDoc?.education || [],
        educationMetrics: extracted.educationMetrics || null,
        summary: extracted.summary || extracted.profileSummary || '',
        email: extracted.email || '',
        phone: extracted.phone || '',
        links,
        projects: Array.isArray(extracted.projects) ? extracted.projects : [],
    };
};

const parseYears = (text) => {
    const match = String(text || '').match(/(\d+(?:\.\d+)?)\+?\s*(?:\-|to)?\s*(\d+(?:\.\d+)?)?\s*(?:years?|yrs?)/i);
    if (!match) return null;
    const minYears = Number(match[1]);
    const maxYears = match[2] ? Number(match[2]) : minYears;
    return { minYears, maxYears };
};

const buildJobKeywords = (job) => {
    const jobSkills = Array.isArray(job.skills) ? job.skills : [];
    const descriptionTokens = normalizeTokens(`${job.title || ''} ${job.description || ''} ${job.requirements || ''}`);
    return uniq([...jobSkills, ...descriptionTokens]).map((term) => String(term).toLowerCase());
};

const buildResumeKeywords = (analysis) => {
    const skillTerms = Array.isArray(analysis?.skills) ? analysis.skills : [];
    const rawTokens = normalizeTokens(analysis?.rawText || '');
    return uniq([...skillTerms, ...rawTokens]).map((term) => String(term).toLowerCase());
};

const scoreMatch = (job, analysis) => {
    const hasAnalysisData = Boolean(
        analysis && (
            (Array.isArray(analysis.skills) && analysis.skills.length > 0) ||
            String(analysis.rawText || '').trim() ||
            (Array.isArray(analysis.experience) && analysis.experience.length > 0) ||
            (Array.isArray(analysis.education) && analysis.education.length > 0) ||
            analysis.educationMetrics
        )
    );

    if (!hasAnalysisData) {
        return {
            score: 0,
            breakdown: {
                skills: 0,
                experience: 0,
                education: 0,
                keywords: 0,
                structure: 0,
            },
            missingKeywords: [],
            strongKeywords: [],
            suggestedImprovements: ['Upload a resume or complete your profile to get an accurate ATS match.'],
            recommendedAction: 'Resume Needed',
        };
    }

    const resumeKeywords = buildResumeKeywords(analysis);
    const jobKeywords = buildJobKeywords(job);
    const jobSkills = uniq((job.skills || []).map((s) => String(s).toLowerCase()));
    const resumeSkills = uniq((analysis?.skills || []).map((s) => String(s).toLowerCase()));
    const resumeText = String(analysis?.rawText || '').toLowerCase();
    const jobText = String([job.title, job.description, job.requirements, job.skills?.join(' ')].filter(Boolean).join(' ')).toLowerCase();

    const exactSkillMatches = jobSkills.filter((skill) => resumeSkills.includes(skill) || resumeKeywords.includes(skill));
    const semanticMatches = jobKeywords.filter((term) => resumeKeywords.includes(term));
    const missingKeywords = jobKeywords.filter((term) => !resumeKeywords.includes(term));

    const skillsCoverage = jobSkills.length ? exactSkillMatches.length / jobSkills.length : semanticMatches.length > 0 ? 0.6 : 0;
    const skillsScore = Math.round(Math.min(40, skillsCoverage * 40 + Math.min(10, semanticMatches.length * 1.5)));

    const requiredYears = parseYears(`${job.description || ''} ${job.requirements || ''}`);
    const resumeYearsMatches = [...resumeText.matchAll(/(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)/g)].map((match) => Number(match[1]));
    const yearsOnResume = resumeYearsMatches.length ? Math.max(...resumeYearsMatches) : (Array.isArray(analysis?.experience) ? analysis.experience.length : 0);

    let experienceScore = 12;
    if (requiredYears) {
        const gap = Math.max(0, requiredYears.minYears - yearsOnResume);
        experienceScore = gap === 0 ? 25 : Math.max(5, 25 - gap * 8);
    } else if (yearsOnResume >= 3) {
        experienceScore = 22;
    } else if (yearsOnResume >= 1) {
        experienceScore = 16;
    }

    const eduTerms = ['degree', 'bachelor', 'master', 'b.tech', 'btech', 'm.tech', 'mba', 'mca', 'phd', 'certification', 'certified'];
    const jobEducationTerms = eduTerms.filter((term) => jobText.includes(term));
    const resumeEducationText = `${JSON.stringify(analysis?.education || {})} ${resumeText}`.toLowerCase();
    const hasEducationMatch = jobEducationTerms.some((term) => resumeEducationText.includes(term));
    const certTerms = ['aws', 'azure', 'docker', 'kubernetes', 'pmp', 'scrum', 'oracle', 'google', 'microsoft'];
    const jobCertTerms = certTerms.filter((term) => jobText.includes(term));
    const resumeCertTerms = certTerms.filter((term) => resumeEducationText.includes(term));
    const educationScore = Math.min(10, (hasEducationMatch ? 6 : 2) + Math.min(4, resumeCertTerms.filter((term) => jobCertTerms.includes(term)).length * 2));

    const keywordDensity = jobKeywords.length
        ? jobKeywords.reduce((acc, term) => acc + (resumeKeywords.includes(term) ? 1 : 0), 0) / jobKeywords.length
        : 0;
    const repeatedKeywords = uniq(resumeKeywords.filter((term, index, arr) => arr.indexOf(term) !== index));
    const stuffingPenalty = Math.min(6, repeatedKeywords.length > 20 ? 6 : 0);
    const keywordScore = Math.max(0, Math.round(Math.min(15, keywordDensity * 15 + Math.min(3, semanticMatches.length / 2))) - stuffingPenalty);

    const structureChecks = [
        Boolean(analysis?.rawText),
        (analysis?.skills || []).length > 0,
        (analysis?.experience || []).length > 0,
        Boolean(analysis?.education?.length || analysis?.educationMetrics),
        Boolean(analysis?.summary),
        Boolean(analysis?.email || analysis?.phone),
        Boolean(analysis?.links?.linkedin || analysis?.links?.github || analysis?.links?.portfolio),
        (analysis?.projects || []).length > 0,
    ];
    const structureScore = Math.round((structureChecks.filter(Boolean).length / structureChecks.length) * 10);

    const score = Math.max(0, Math.min(100, skillsScore + experienceScore + educationScore + keywordScore + structureScore));
    const strongKeywords = uniq([...exactSkillMatches, ...semanticMatches]).slice(0, 10);
    const improvementTips = [];

    if (missingKeywords.length) improvementTips.push(`Add keywords: ${missingKeywords.slice(0, 8).join(', ')}`);
    if (!exactSkillMatches.length) improvementTips.push('Add the most important job skills exactly as written in the job description.');
    if (requiredYears && yearsOnResume < requiredYears.minYears) improvementTips.push(`Highlight at least ${requiredYears.minYears} years of relevant experience.`);
    if (!hasEducationMatch && jobEducationTerms.length) improvementTips.push('Add the required degree or certification in the education section.');
    if (repeatedKeywords.length > 15) improvementTips.push('Reduce keyword stuffing and keep wording natural.');
    if (!(analysis?.summary)) improvementTips.push('Add a concise professional summary at the top of the resume.');

    let recommendedAction = 'Low Match (Below 50)';
    if (score >= 85) recommendedAction = 'Excellent Match (85–100)';
    else if (score >= 70) recommendedAction = 'Good Match (70–84)';
    else if (score >= 50) recommendedAction = 'Moderate Match (50–69)';

    return {
        score,
        breakdown: {
            skills: Math.round((skillsScore / 40) * 100),
            experience: Math.round((experienceScore / 25) * 100),
            education: Math.round((educationScore / 10) * 100),
            keywords: Math.round((keywordScore / 15) * 100),
            structure: Math.round((structureScore / 10) * 100),
        },
        missingKeywords: uniq(missingKeywords).slice(0, 12),
        strongKeywords,
        suggestedImprovements: improvementTips.slice(0, 5),
        recommendedAction,
    };
};

// Simple matching: score = intersection(skills) / job.skills.length * 100
exports.getMatches = async (req, res, next) => {
    try {
        const seeker = await SeekerProfile.findOne({ user: req.user.id })
            .populate({ path: 'resumeData', select: 'rawText extracted' })
            .populate({ path: 'parsedResumeData', select: 'rawText extracted' });
        if (!seeker) return res.status(404).json({ status: 'fail', message: 'Profile not found' });

        const analysisDoc = await ResumeAnalysis.findOne({ seeker: seeker._id, status: 'complete' }).sort('-updatedAt');
        const resumeDoc = seeker.resumeData || seeker.parsedResumeData || null;
        const analysis = normalizeAnalysisSource(analysisDoc, resumeDoc);

        const jobId = String(req.query.jobId || '').trim();
        const jobFilter = jobId ? { _id: jobId, status: 'Active' } : { status: 'Active' };
        const jobs = await Job.find(jobFilter).populate('recruiter', 'companyName companyLogo companyWebsite');

        if (jobId) {
            const job = jobs[0] || null;
            if (!job) {
                return res.status(404).json({ status: 'fail', message: 'Job not found' });
            }

            const ats = scoreMatch(job, analysis);
            return res.status(200).json({
                status: 'success',
                data: {
                    match: {
                        job,
                        score: ats.score,
                        ats,
                        reasons: [...(ats.strongKeywords || []).slice(0, 6)].map((keyword) => ({ reason: `Matches keyword ${keyword}`, weight: 1 }))
                    }
                }
            });
        }

        const scored = jobs.map(job => {
            const ats = scoreMatch(job, analysis);
            return {
                job,
                score: ats.score,
                ats,
                reasons: [...(ats.strongKeywords || []).slice(0, 6)].map((keyword) => ({ reason: `Matches keyword ${keyword}`, weight: 1 }))
            };
        }).sort((a,b) => b.score - a.score).slice(0, 20);

        res.status(200).json({ status: 'success', results: scored.length, data: { matches: scored } });
    } catch (error) { next(error); }
};
