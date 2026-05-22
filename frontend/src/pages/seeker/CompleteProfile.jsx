import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { Loader2, UploadCloud, ImagePlus, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';

const splitInput = (value) => String(value || '').split(',').map((item) => item.trim()).filter(Boolean);
const linesInput = (value) => String(value || '').split('\n').map((item) => item.trim()).filter(Boolean);
const normalizeEmail = (value) => {
    const match = String(value || '').match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    return match ? match[0].toLowerCase() : String(value || '').trim();
};

const CompleteProfile = () => {
    const queryClient = useQueryClient();
    const { register, handleSubmit, setValue, watch, reset } = useForm({
        defaultValues: {
            fullName: '',
            email: '',
            phone: '',
            dob: '',
            gender: '',
            address: '',
            city: '',
            state: '',
            country: '',
            education: {
                tenthPercentage: '',
                twelfthPercentage: '',
                collegeGPA: '',
                hasHigherDegree: false,
                higherDegree: ''
            },
            urls: { linkedin: '', github: '', portfolio: '' },
            skillsText: '',
            certificationsText: '',
            projectsText: '',
            experienceText: '',
            preferences: { currentStatus: 'Actively Looking', jobRolesText: '', locationsText: '' },
            resumeUrl: '',
            parsedResumeData: '',
            profilePicture: '',
            profilePictureName: ''
        }
    });
    const [isParsing, setIsParsing] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [profilePreview, setProfilePreview] = useState('');
    const [resumeAts, setResumeAts] = useState(null);
    const navigate = useNavigate();
    const updateUser = useAuthStore(state => state.updateUser);
    const hasHigherDegree = watch('education.hasHigherDegree');

    const { data: profile, isLoading: isProfileLoading } = useQuery({
        queryKey: ['seeker-profile'],
        queryFn: async () => {
            try {
                const res = await api.get('/seeker/profile');
                return res.data?.data?.profile || null;
            } catch (error) {
                if (error.response?.status === 404) {
                    return null;
                }
                throw error;
            }
        },
        placeholderData: () => queryClient.getQueryData(['seeker-profile']) || null,
        staleTime: 120000
    });

    useEffect(() => {
        if (!profile) return;

        reset({
            fullName: profile.fullName || '',
            email: normalizeEmail(profile.email || ''),
            phone: profile.phone || '',
            dob: profile.dob ? new Date(profile.dob).toISOString().slice(0, 10) : '',
            gender: profile.gender || '',
            address: profile.address || '',
            city: profile.city || '',
            state: profile.state || '',
            country: profile.country || '',
            education: {
                tenthPercentage: profile.education?.tenthPercentage || '',
                twelfthPercentage: profile.education?.twelfthPercentage || '',
                collegeGPA: profile.education?.collegeGPA || '',
                hasHigherDegree: Boolean(profile.education?.higherDegree),
                higherDegree: profile.education?.higherDegree || ''
            },
            urls: {
                linkedin: profile.urls?.linkedin || '',
                github: profile.urls?.github || '',
                portfolio: profile.urls?.portfolio || ''
            },
            skillsText: Array.isArray(profile.skills) ? profile.skills.join(', ') : '',
            certificationsText: Array.isArray(profile.certifications) ? profile.certifications.join(', ') : '',
            projectsText: Array.isArray(profile.projects) ? profile.projects.map((item) => item.title).join('\n') : '',
            experienceText: Array.isArray(profile.experience) ? profile.experience.map((item) => item.role).join('\n') : '',
            preferences: {
                currentStatus: profile.preferences?.currentStatus || 'Actively Looking',
                jobRolesText: Array.isArray(profile.preferences?.jobRoles) ? profile.preferences.jobRoles.join(', ') : '',
                locationsText: Array.isArray(profile.preferences?.locations) ? profile.preferences.locations.join(', ') : ''
            },
            resumeUrl: profile.resumeUrl || '',
            parsedResumeData: profile.resumeData?._id || profile.parsedResumeData || '',
            profilePicture: profile.profilePicture || '',
            profilePictureName: ''
        });

        if (profile.profilePicture) {
            setProfilePreview(profile.profilePicture);
        }
        const extracted = profile.resumeData?.extracted || {};
        setResumeAts(extracted.atsScore != null ? {
            score: Number(extracted.atsScore) || 0,
            summary: extracted.atsSummary || '',
            tips: Array.isArray(extracted.atsImprovementTips) ? extracted.atsImprovementTips : [],
            breakdown: extracted.atsBreakdown || {},
            strongKeywords: Array.isArray(extracted.atsStrongKeywords) ? extracted.atsStrongKeywords : [],
            missingKeywords: Array.isArray(extracted.atsMissingKeywords) ? extracted.atsMissingKeywords : [],
            recommendedAction: extracted.atsRecommendedAction || ''
        } : null);
    }, [profile, reset]);

    const isLoadingProfile = isProfileLoading && !profile;
    const hasProfile = Boolean(profile);

    const handleResumeUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const allowed = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        if (!allowed.includes(file.type)) {
            toast.error('Please upload a PDF or DOCX resume.');
            return;
        }

        const formData = new FormData();
        formData.append('resume', file);

        setIsParsing(true);
        const parseToast = toast.loading('Extracting data from resume...');

        try {
            const res = await api.post('/seeker/parse-resume', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            const parsed = res.data.data.extracted || res.data.data;
            const { name, email, phone, links, skills, certifications, projects, experience, resumeDataId, address, location, educationMetrics } = parsed;
            if (name) setValue('fullName', name);
            if (email) setValue('email', normalizeEmail(email));
            if (phone) setValue('phone', phone);
            if (address || location) {
                setValue('address', address || location);
            }
            if (educationMetrics?.tenthPercentage) setValue('education.tenthPercentage', educationMetrics.tenthPercentage);
            if (educationMetrics?.twelfthPercentage) setValue('education.twelfthPercentage', educationMetrics.twelfthPercentage);
            if (educationMetrics?.collegeGPA) {
                const g = Number(educationMetrics.collegeGPA);
                setValue('education.collegeGPA', Number.isFinite(g) ? g : educationMetrics.collegeGPA);
            }
            if (links?.linkedin) setValue('urls.linkedin', links.linkedin);
            if (links?.github) setValue('urls.github', links.github);
            if (links?.portfolio) setValue('urls.portfolio', links.portfolio);
            if (skills?.length) setValue('skillsText', skills.join(', '));
            if (certifications?.length) setValue('certificationsText', certifications.join(', '));
            if (projects?.length) setValue('projectsText', projects.join('\n'));
            if (experience?.length) setValue('experienceText', experience.join('\n'));
            if (resumeDataId) setValue('parsedResumeData', resumeDataId);
            setResumeAts(Number.isFinite(Number(parsed.atsScore)) ? {
                score: Number(parsed.atsScore),
                summary: parsed.atsSummary || '',
                tips: Array.isArray(parsed.atsImprovementTips) ? parsed.atsImprovementTips : [],
                breakdown: parsed.atsBreakdown || {},
                strongKeywords: Array.isArray(parsed.atsStrongKeywords) ? parsed.atsStrongKeywords : [],
                missingKeywords: Array.isArray(parsed.atsMissingKeywords) ? parsed.atsMissingKeywords : [],
                recommendedAction: parsed.atsRecommendedAction || ''
            } : null);
            toast.success('Resume parsed. Review and save your profile.', { id: parseToast });
        } catch (error) {
            toast.error(error.response?.data?.message || 'Could not parse resume. Please enter manually.', { id: parseToast });
        } finally {
            setIsParsing(false);
        }
    };

    const handleProfilePictureUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            toast.error('Please upload an image file for the profile picture.');
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            const result = String(reader.result || '');
            setProfilePreview(result);
            setValue('profilePicture', result, { shouldDirty: true });
            setValue('profilePictureName', file.name, { shouldDirty: true });
        };
        reader.readAsDataURL(file);
    };

    const clearProfilePicture = () => {
        setProfilePreview('');
        setValue('profilePicture', '', { shouldDirty: true });
        setValue('profilePictureName', '', { shouldDirty: true });
    };

    const onSubmit = async (data) => {
        data.email = normalizeEmail(data.email);
        data.skills = splitInput(data.skillsText);
        data.certifications = splitInput(data.certificationsText);
        data.projects = linesInput(data.projectsText).map((title) => ({ title }));
        data.experience = linesInput(data.experienceText).map((role) => ({ role }));
        data.preferences.jobRoles = splitInput(data.preferences?.jobRolesText);
        data.preferences.locations = splitInput(data.preferences?.locationsText);
        const higherDegree = String(data.education?.higherDegree || '').trim();
        if (!data.education?.hasHigherDegree || !higherDegree) {
            delete data.education.higherDegree;
        } else {
            data.education.higherDegree = higherDegree;
        }
        data.resumeUrl = String(data.resumeUrl || '').trim() || undefined;
        if (!data.parsedResumeData) delete data.parsedResumeData;
        delete data.skillsText;
        delete data.certificationsText;
        delete data.projectsText;
        delete data.experienceText;
        if (data.preferences) {
            delete data.preferences.jobRolesText;
            delete data.preferences.locationsText;
        }

        setIsSubmitting(true);
        try {
            await api.post('/seeker/profile', data);
            updateUser({ isProfileComplete: true });
            queryClient.invalidateQueries({ queryKey: ['seeker-dashboard'] });
            queryClient.invalidateQueries({ queryKey: ['seeker-profile'] });
            toast.success('Profile completed successfully.');
            navigate('/jobs');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to save profile');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="mx-auto max-w-5xl rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-white)] p-6 shadow-sm sm:p-8">
            {isLoadingProfile && (
                <div className="mb-6 rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-bg-base)] p-4 text-sm text-[var(--color-text-gray)]">
                    Loading your profile...
                </div>
            )}
            {!isLoadingProfile && !hasProfile && (
                <div className="mb-6 rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-bg-base)] p-4 text-sm text-[var(--color-text-gray)]">
                    No saved profile found yet. Fill the form below to continue.
                </div>
            )}

            <div className="mb-8 border-b pb-6">
                <h1 className="text-3xl font-bold text-[var(--color-navy)]">Complete Your Profile</h1>
                <p className="mt-2 text-[var(--color-text-gray)]">Complete this once, then apply to jobs in one click.</p>
            </div>

            <div className="mb-8 flex flex-col gap-4 rounded-xl border border-dashed border-[var(--color-light-blue)] bg-[var(--color-bg-base)] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h3 className="flex items-center gap-2 font-bold text-[var(--color-navy)]">
                        <UploadCloud className="text-[var(--color-primary)]" /> Smart Resume Parse
                    </h3>
                    <p className="mt-1 text-sm text-[var(--color-text-gray)]">Upload PDF or DOCX. HireWave autofills likely fields and keeps you in control.</p>
                </div>
                <input type="file" id="resumeUpload" className="hidden" accept=".pdf,.docx" onChange={handleResumeUpload} disabled={isParsing} />
                <label htmlFor="resumeUpload" className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--color-primary)] px-5 py-3 font-medium text-white transition hover:bg-[var(--color-primary-dark)]">
                    {isParsing ? <Loader2 className="animate-spin" size={18} /> : 'Upload Resume'}
                </label>
            </div>

            {resumeAts !== null && (
                <div className="mb-8 rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-white)] p-5 shadow-sm">
                    <div className="flex flex-col gap-5">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <p className="text-sm font-semibold text-[var(--color-text-gray)]">ATS Score</p>
                                <h3 className="text-3xl font-bold text-[var(--color-navy)]">{resumeAts.score}/100</h3>
                                <p className="mt-1 text-sm text-[var(--color-text-gray)]">{resumeAts.summary || (resumeAts.score >= 80 ? 'Strong resume' : resumeAts.score >= 60 ? 'Good resume' : 'Needs improvement')}</p>
                                {resumeAts.recommendedAction && <p className="mt-1 text-sm font-semibold text-[var(--color-primary)]">{resumeAts.recommendedAction}</p>}
                            </div>
                            <div className="w-full max-w-xs">
                                <div className="h-3 overflow-hidden rounded-full bg-[var(--color-bg-base)]">
                                    <div className="h-full rounded-full bg-[var(--color-primary)] transition-all" style={{ width: `${resumeAts.score}%` }} />
                                </div>
                            </div>
                        </div>

                        <div className="grid gap-3 md:grid-cols-3">
                            {[
                                ['Skills', resumeAts.breakdown?.skills],
                                ['Experience', resumeAts.breakdown?.experience],
                                ['Education', resumeAts.breakdown?.education],
                            ].map(([label, value]) => (
                                <div key={label} className="rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-bg-base)] p-3">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-gray)]">{label}</p>
                                    <p className="mt-1 text-lg font-bold text-[var(--color-navy)]">{Number.isFinite(Number(value)) ? `${value}%` : '0%'}</p>
                                </div>
                            ))}
                        </div>

                        <div className="rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-bg-base)] p-4">
                            <p className="text-sm font-semibold text-[var(--color-navy)]">Strong matching keywords</p>
                            <div className="mt-3 flex flex-wrap gap-2">
                                {(resumeAts.strongKeywords || []).length ? resumeAts.strongKeywords.map((item) => (
                                    <span key={item} className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">{item}</span>
                                )) : <span className="text-sm text-[var(--color-text-gray)]">No strong keywords detected yet.</span>}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
                <section>
                    <h2 className="mb-4 border-b pb-2 text-lg font-bold">Basic Information</h2>
                    <div className="mb-6 rounded-2xl border border-dashed border-[var(--color-light-blue)] bg-[var(--color-bg-base)] p-5">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-3">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-[var(--color-primary)]">
                                    <ImagePlus size={22} />
                                </div>
                                <div>
                                    <p className="font-semibold text-[var(--color-navy)]">Add a profile photo</p>
                                    <p className="text-sm text-[var(--color-text-gray)]">Saved with your seeker profile for later use.</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <input id="profilePictureUpload" type="file" accept="image/*" className="hidden" onChange={handleProfilePictureUpload} />
                                <label htmlFor="profilePictureUpload" className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-3 font-medium text-white transition hover:bg-[var(--color-primary-dark)]">
                                    Choose Image
                                </label>
                                {profilePreview && (
                                    <button type="button" onClick={clearProfilePicture} className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-light-gray)] px-4 py-3 text-sm font-medium text-[var(--color-text-gray)] transition hover:bg-[var(--color-white)]">
                                        <X size={16} /> Remove
                                    </button>
                                )}
                            </div>
                        </div>

                        {profilePreview ? (
                            <div className="mt-5 flex items-center gap-4">
                                <img src={profilePreview} alt="Profile preview" className="h-20 w-20 rounded-full object-cover ring-2 ring-white shadow-sm" />
                                <div>
                                    <p className="text-sm font-medium text-[var(--color-navy)]">Preview ready</p>
                                    <p className="text-sm text-[var(--color-text-gray)]">This image will be stored in the profile document.</p>
                                </div>
                            </div>
                        ) : (
                            <p className="mt-5 text-sm text-[var(--color-text-gray)]">PNG, JPG, or WebP recommended.</p>
                        )}
                    </div>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <input {...register('fullName', { required: true })} autoComplete="name" placeholder="Full Name" className="input" />
                        <input {...register('email', { required: true })} type="email" autoComplete="email" placeholder="Email" className="input" />
                        <input {...register('phone', { required: true })} autoComplete="tel" placeholder="Phone Number" className="input" />
                        <input {...register('dob')} type="date" autoComplete="bday" className="input" />
                        <select {...register('gender')} className="input bg-[var(--color-white)]">
                            <option value="">Gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                            <option value="Prefer not to say">Prefer not to say</option>
                        </select>
                        <select {...register('preferences.currentStatus')} className="input bg-[var(--color-white)]">
                            <option value="Actively Looking">Actively Looking</option>
                            <option value="Open to Offers">Open to Offers</option>
                            <option value="Not Looking">Not Looking</option>
                        </select>
                    </div>
                </section>

                <section>
                <input type="hidden" {...register('profilePicture')} />
                <input type="hidden" {...register('profilePictureName')} />
                </section>

                <section>
                    <h2 className="mb-4 border-b pb-2 text-lg font-bold">Address</h2>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <input {...register('address')} placeholder="Address" className="input" />
                        <input {...register('city')} placeholder="City" className="input" />
                        <input {...register('state')} placeholder="State" className="input" />
                        <input {...register('country')} placeholder="Country" className="input" />
                    </div>
                </section>

                <section>
                    <h2 className="mb-4 border-b pb-2 text-lg font-bold">Education</h2>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                        <input type="number" step="0.01" {...register('education.tenthPercentage')} placeholder="10th Percentage" className="input" />
                        <input type="number" step="0.01" {...register('education.twelfthPercentage')} placeholder="12th Percentage" className="input" />
                        <input type="number" step="0.01" {...register('education.collegeGPA')} placeholder="College GPA" className="input" />
                    </div>
                    <label className="mt-4 flex items-center gap-2 text-sm font-medium">
                        <input type="checkbox" {...register('education.hasHigherDegree')} className="h-4 w-4" /> Higher Degree Available?
                    </label>
                    {hasHigherDegree && (
                        <select {...register('education.higherDegree')} className="input mt-4 max-w-xs bg-[var(--color-white)]">
                            <option value="">Select degree</option>
                            <option value="PhD">PhD</option>
                            <option value="M.Tech">M.Tech</option>
                            <option value="MBA">MBA</option>
                            <option value="MCA">MCA</option>
                            <option value="Others">Others</option>
                        </select>
                    )}
                </section>

                <section>
                    <h2 className="mb-4 border-b pb-2 text-lg font-bold">Professional Profile</h2>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <input {...register('urls.linkedin')} placeholder="LinkedIn URL" className="input" />
                        <input {...register('urls.github')} placeholder="GitHub URL" className="input" />
                        <input {...register('urls.portfolio')} placeholder="Portfolio URL" className="input" />
                        <input {...register('resumeUrl')} placeholder="Resume URL (optional)" className="input" />
                        <textarea {...register('skillsText')} rows={3} placeholder="Skills, comma separated" className="input md:col-span-2" />
                        <textarea {...register('certificationsText')} rows={3} placeholder="Certifications, comma separated" className="input" />
                        <textarea {...register('projectsText')} rows={3} placeholder="Projects, one per line" className="input" />
                        <textarea {...register('experienceText')} rows={3} placeholder="Experience, one per line" className="input" />
                        <input {...register('preferences.jobRolesText')} placeholder="Preferred job roles, comma separated" className="input" />
                        <input {...register('preferences.locationsText')} placeholder="Preferred locations, comma separated" className="input" />
                    </div>
                </section>

                <input type="hidden" {...register('parsedResumeData')} />

                <button type="submit" disabled={isSubmitting} className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--color-primary)] py-3 font-semibold text-white transition hover:bg-[var(--color-primary-dark)] disabled:opacity-70">
                    {isSubmitting ? <Loader2 className="animate-spin" /> : 'Save Profile & Continue'}
                </button>
            </form>
        </div>
    );
};

export default CompleteProfile;
