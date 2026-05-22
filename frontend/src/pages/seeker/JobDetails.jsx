import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, Briefcase, Building2, CalendarDays, CheckCircle, Clock3, IndianRupee, Loader2, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import JobCard from '../../components/seeker/JobCard';
import { useAuthStore } from '../../store/useAuthStore';
import { formatCompensation } from '../../utils/compensation';

const JobDetails = () => {
    const { jobId } = useParams();
    const user = useAuthStore((state) => state.user);
    const isRecruiter = user?.role === 'recruiter';
    const [resumeFile, setResumeFile] = useState(null);
    const fileInputRef = useRef(null);

    const { data, isLoading, error } = useQuery({
        queryKey: ['job', jobId],
        queryFn: async () => {
            const res = await api.get(`/jobs/${jobId}`);
            return res.data.data;
        }
    });

    const { data: matchData, isLoading: isMatchLoading } = useQuery({
        queryKey: ['job-match', jobId],
        queryFn: async () => {
            const res = await api.get('/job-matches', { params: { jobId } });
            return res.data.data?.match || null;
        },
        enabled: Boolean(jobId) && !isRecruiter
    });

    const applyMutation = useMutation({
        mutationFn: async () => {
            if (resumeFile) {
                const formData = new FormData();
                formData.append('resume', resumeFile);
                const res = await api.post(`/applications/jobs/${jobId}/apply`, formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
                return res.data;
            }

            const res = await api.post(`/applications/jobs/${jobId}/apply`);
            return res.data;
        },
        onSuccess: (res) => {
            toast.success(res.message);
            setResumeFile(null);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        },
        onError: (err) => toast.error(err.response?.data?.message || 'Failed to apply.')
    });

    if (isLoading) return <div className="flex justify-center p-12"><Loader2 className="animate-spin text-[var(--color-primary)]" /></div>;
    if (error) return <div className="rounded-xl bg-red-50 p-8 text-center text-red-600">Unable to load job details.</div>;

    const job = data?.job;
    const similarJobs = data?.similarJobs || [];
    const companyWebsite = String(job?.recruiter?.companyWebsite || '').trim();
    const companyWebsiteHref = companyWebsite
        ? (/^https?:\/\//i.test(companyWebsite) ? companyWebsite : `https://${companyWebsite}`)
        : '';

    return (
        <div className="mx-auto max-w-6xl">
            <Link to="/jobs" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-primary)]"><ArrowLeft size={16} /> Back to jobs</Link>
            <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
                <article className="rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-white)] p-6 shadow-sm">
                    <div className="flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                            <h1 className="text-3xl font-bold text-[var(--color-navy)]">{job.title}</h1>
                            <p className="mt-2 flex items-center gap-2 text-[var(--color-text-gray)]"><Building2 size={18} /> {job.recruiter?.companyName || 'ExpertPLM Hiring Partner'}</p>
                        </div>
                        {isRecruiter ? (
                            <div className="rounded-lg bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
                                Recruiter accounts cannot apply to jobs.
                            </div>
                        ) : (
                            <button onClick={() => applyMutation.mutate()} disabled={applyMutation.isPending} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--color-primary)] px-5 py-3 font-semibold text-white transition hover:bg-[var(--color-primary-dark)]">
                                {applyMutation.isPending ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle size={18} />} One-Click Apply 
                            </button>
                        )}
                    </div>

                    {!isRecruiter && (
                        <div className="mb-6 rounded-xl border border-dashed border-[var(--color-light-blue)] bg-[var(--color-bg-base)] p-4">
                        <p className="mb-2 text-sm font-semibold text-[var(--color-navy)]">Optional: attach a resume for this application</p>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".pdf,.doc,.docx"
                                onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                                className="block w-full text-sm text-[var(--color-text-gray)] file:mr-4 file:rounded-lg file:border-0 file:bg-[var(--color-primary)] file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-[var(--color-primary-dark)]"
                            />
                            {resumeFile && <span className="text-sm font-medium text-[var(--color-navy)]">{resumeFile.name}</span>}
                        </div>
                        </div>
                    )}

                    <div className="my-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <Info icon={Briefcase} label={job.jobType} />
                        <Info icon={MapPin} label={job.location || 'Remote'} />
                        <Info icon={IndianRupee} label={formatCompensation(job)} />
                        <Info icon={CalendarDays} label={job.applicationDeadline ? new Date(job.applicationDeadline).toLocaleDateString() : 'Open deadline'} />
                    </div>

                    <section className="space-y-6">
                        <Block title="Description" body={job.description} />
                        <Block title="Requirements" body={job.requirements} />
                        <div>
                            <h2 className="mb-3 text-lg font-bold text-[var(--color-navy)]">Skills Required</h2>
                            <div className="flex flex-wrap gap-2">
                                {job.skills?.map((skill) => <span key={skill} className="rounded-lg bg-blue-50 px-3 py-1 text-sm font-semibold text-[var(--color-primary)]">{skill}</span>)}
                            </div>
                        </div>
                        {job.hiringWorkflow?.length > 0 && (
                            <div>
                                <h2 className="mb-3 text-lg font-bold text-[var(--color-navy)]">Hiring Workflow</h2>
                                <div className="grid gap-3">
                                    {job.hiringWorkflow.map((step, index) => (
                                        <div key={`${step.stepName}-${index}`} className="rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-bg-base)] p-4">
                                            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--color-primary)]">Round {index + 1}</p>
                                            <p className="text-sm font-semibold text-[var(--color-navy)]">{step.stepName}</p>
                                            {step.description ? <p className="mt-1 text-sm text-[var(--color-text-gray)]">{step.description}</p> : null}
                                            {step.assignedTo ? <p className="mt-2 text-xs font-semibold text-[var(--color-text-gray)]">Delegated to: {step.assignedTo}</p> : null}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </section>
                </article>

                <aside className="space-y-5">
                    <div className="rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-white)] p-5 shadow-sm">
                        <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0 flex-1">
                                <h2 className="text-lg font-bold text-[var(--color-navy)]">Recruiter Info</h2>
                                <p className="mt-2 font-semibold text-[var(--color-navy)] truncate">{job.recruiter?.companyName}</p>
                            </div>
                            {job.recruiter?.companyLogo ? (
                                <img src={job.recruiter.companyLogo} alt={`${job.recruiter?.companyName || 'Company'} logo`} className="h-12 w-12 shrink-0 rounded-2xl border border-[var(--color-light-gray)] object-cover bg-white" />
                            ) : null}
                        </div>
                        {companyWebsiteHref ? (
                            <a
                                href={companyWebsiteHref}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-3 inline-block text-sm font-semibold text-[var(--color-primary)] hover:underline"
                            >
                                {job.recruiter?.companyWebsite}
                            </a>
                        ) : null}
                        <p className="mt-3 text-sm leading-6 text-[var(--color-text-gray)]">{job.recruiter?.companyDescription || 'Recruiter details will appear here as the company profile is completed.'}</p>
                    </div>

                    {!isRecruiter && (
                        <div className="rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-white)] p-5 shadow-sm">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <h2 className="text-lg font-bold text-[var(--color-navy)]">Your Resume Match</h2>
                                    <p className="mt-1 text-sm text-[var(--color-text-gray)]">ATS-style match for this role.</p>
                                </div>
                                <Clock3 className="text-[var(--color-primary)]" size={18} />
                            </div>

                            {isMatchLoading ? (
                                <p className="mt-4 text-sm text-[var(--color-text-gray)]">Calculating match...</p>
                            ) : matchData ? (
                                <>
                                    <div className="mt-4 flex items-end gap-3">
                                        <div className="text-4xl font-bold text-[var(--color-navy)]">{Math.round(matchData.score || 0)}%</div>
                                        <div className="pb-1">
                                            <p className="text-sm font-semibold text-[var(--color-primary)]">{matchData.ats?.recommendedAction || 'Match available'}</p>
                                            <p className="text-xs text-[var(--color-text-gray)]">{matchData.ats?.score >= 70 ? 'Strong fit' : matchData.ats?.score >= 50 ? 'Moderate fit' : 'Needs improvement'}</p>
                                        </div>
                                    </div>

                                    <div className="mt-4 space-y-2">
                                        {[
                                            ['Skills', matchData.ats?.breakdown?.skills],
                                            ['Experience', matchData.ats?.breakdown?.experience],
                                            ['Education', matchData.ats?.breakdown?.education],
                                            ['Keywords', matchData.ats?.breakdown?.keywords],
                                        ].map(([label, value]) => (
                                            <div key={label}>
                                                <div className="mb-1 flex items-center justify-between text-xs font-semibold text-[var(--color-text-gray)]">
                                                    <span>{label}</span>
                                                    <span>{Number.isFinite(Number(value)) ? `${Math.round(Number(value))}%` : '0%'}</span>
                                                </div>
                                                <div className="h-2 rounded-full bg-[var(--color-bg-base)]">
                                                    <div className="h-2 rounded-full bg-[var(--color-primary)] transition-all" style={{ width: `${Math.max(0, Math.min(100, Number(value) || 0))}%` }} />
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {Array.isArray(matchData.ats?.strongKeywords) && matchData.ats.strongKeywords.length > 0 && (
                                        <div className="mt-4">
                                            <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-text-gray)]">Strong keywords</p>
                                            <div className="mt-2 flex flex-wrap gap-2">
                                                {matchData.ats.strongKeywords.slice(0, 6).map((keyword) => (
                                                    <span key={keyword} className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">{keyword}</span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                </>
                            ) : (
                                <p className="mt-4 text-sm text-[var(--color-text-gray)]">Complete your profile and upload a resume to see your match score here.</p>
                            )}
                        </div>
                    )}
                </aside>
            </div>

            {similarJobs.length > 0 && (
                <section className="mt-10">
                    <h2 className="mb-4 text-xl font-bold text-[var(--color-navy)]">Similar Jobs</h2>
                    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {similarJobs.map((similar) => <JobCard key={similar._id} job={similar} />)}
                    </div>
                </section>
            )}
        </div>
    );
};

const Info = ({ icon: Icon, label }) => (
    <div className="flex items-center gap-2 rounded-lg bg-[var(--color-bg-base)] p-3 text-sm font-semibold text-[var(--color-navy)] min-w-0">
        <Icon size={17} className="shrink-0 text-[var(--color-primary)]" /> <span className="truncate">{label}</span>
    </div>
);

const Block = ({ title, body }) => (
    <div>
        <h2 className="mb-2 text-lg font-bold text-[var(--color-navy)]">{title}</h2>
        <p className="whitespace-pre-line leading-7 text-[var(--color-text-gray)]">{body}</p>
    </div>
);

export default JobDetails;
