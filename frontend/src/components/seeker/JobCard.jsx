import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../api/axios';
import { Briefcase, MapPin, Hourglass, Calendar, CheckCircle, Bookmark, ExternalLink, IndianRupee } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { formatCompensation } from '../../utils/compensation';

const JobCard = ({ job, isApplied, savedJobIds }) => {
    const queryClient = useQueryClient();
    const user = useAuthStore((state) => state.user);
    const isRecruiter = user?.role === 'recruiter';
    const [isSaved, setIsSaved] = useState(Boolean(savedJobIds?.has?.(job._id) || job.isSaved || job.saved || false));

    useEffect(() => {
        setIsSaved(Boolean(savedJobIds?.has?.(job._id) || job.isSaved || job.saved || false));
    }, [job._id, job.isSaved, job.saved, savedJobIds]);

    // The legendary 1-Click Apply logic Mutation
    const applyMutation = useMutation({
        mutationFn: async (jobId) => {
            const res = await api.post(`/applications/jobs/${jobId}/apply`);
            return res.data;
        },
        onSuccess: (data) => {
            toast.success(data.message);
            queryClient.invalidateQueries({ queryKey: ['my-applications'] });
            queryClient.invalidateQueries({ queryKey: ['jobs'] });
        },
        onError: (error) => {
            toast.error(error.response?.data?.message || 'Failed to apply.');
        }
    });

    const saveMutation = useMutation({
        mutationFn: async () => {
            const res = await api.patch(`/seeker/saved-jobs/${job._id}`);
            return res.data;
        },
        onSuccess: (data) => toast.success(data.message),
        onError: () => toast.error('Login as a job seeker to save jobs.')
    });

    const toggleSave = async () => {
        try {
            const res = await saveMutation.mutateAsync();
            const saved = Boolean(res?.data?.saved);
            setIsSaved(saved);

            queryClient.setQueryData(['seeker-dashboard'], (current) => {
                if (!current) return current;
                const currentSavedJobs = Array.isArray(current.savedJobs) ? current.savedJobs : [];
                const withoutJob = currentSavedJobs.filter((savedJob) => savedJob?._id !== job._id);
                return {
                    ...current,
                    savedJobs: saved ? [...withoutJob, job] : withoutJob
                };
            });

            queryClient.invalidateQueries({ queryKey: ['jobs'] });
            queryClient.invalidateQueries({ queryKey: ['job', job._id] });
        } catch {
            // handled by mutation onError
        }
    };

    const handleApply = () => {
        applyMutation.mutate(job._id);
    };

    const deadlineLabel = job.applicationDeadline
        ? (() => {
            const now = new Date();
            const dl = new Date(job.applicationDeadline);
            const diff = dl.getTime() - now.getTime();
            if (diff <= 0) return 'Deadline passed';
            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            if (days >= 1) return `${days} day${days > 1 ? 's' : ''} left`;
            return `${hours} hour${hours > 1 ? 's' : ''} left`;
        })()
        : 'Open until filled';

    const postedDate = new Date(job.createdAt).toLocaleDateString();

    return (
        <div className="overflow-hidden bg-[var(--color-white)] border border-[var(--color-light-gray)] rounded-2xl p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg">
            <div className="flex items-start justify-between gap-4 mb-4">
                <div className="min-w-0 flex-1">
                    <h2 className="text-xl font-bold leading-tight text-[var(--color-navy)]">{job.title}</h2>
                    <p className="mt-1 text-[var(--color-text-gray)] truncate">{job.recruiter?.companyName || 'ExpertPLM Company'}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                    {job.recruiter?.companyLogo ? (
                        <img src={job.recruiter.companyLogo} alt={`${job.recruiter?.companyName || 'Company'} logo`} className="h-14 w-14 rounded-2xl border border-[var(--color-light-gray)] bg-white object-cover shrink-0" />
                    ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--color-light-gray)] bg-[var(--color-bg-base)] text-xs font-bold text-[var(--color-primary)]">
                            {String(job.recruiter?.companyName || 'C').slice(0, 1).toUpperCase()}
                        </div>
                    )}
                    <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold tracking-wide text-[var(--color-primary)]">
                        {job.jobType}
                    </span>
                </div>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-3 text-sm text-[var(--color-text-gray)] sm:grid-cols-4">
                <div className="flex items-center gap-1.5 min-w-0 overflow-hidden"><MapPin size={16} className="shrink-0" /> <span className="truncate">{job.location || 'Remote'}</span></div>
                <div className="inline-flex items-center gap-1.5 min-w-0 overflow-visible rounded-full bg-blue-50 px-3 py-1.5 sm:col-span-2">
                    <IndianRupee size={16} className="shrink-0 text-[var(--color-primary)]" />
                    <span className="whitespace-nowrap font-semibold text-[var(--color-navy)] leading-none">{formatCompensation(job, { compact: true })}</span>
                </div>
                <div className="flex items-center gap-1.5 min-w-0 overflow-hidden"><Briefcase size={16} className="shrink-0" /> <span className="truncate">{job.experienceRequired || 'Freshers'}</span></div>
                <div className="min-w-0 overflow-hidden" />
            </div>

            <div className="mb-6 flex flex-wrap gap-2 max-w-full overflow-hidden">
                {job.skills?.slice(0, 3).map((skill, index) => (
                    <span key={index} className="max-w-[140px] truncate rounded-lg border border-[var(--color-light-gray)] bg-[var(--color-bg-base)] px-2.5 py-1 text-xs font-medium text-[var(--color-navy)] inline-block">
                        {skill}
                    </span>
                ))}
                {job.skills?.length > 3 && <span className="px-2 py-1 text-xs font-medium text-gray-500">+{job.skills.length - 3} more</span>}
            </div>
            
            <div className="border-t border-[var(--color-light-gray)] pt-4 flex items-end justify-between gap-3">
                <div className="flex flex-col gap-2 text-xs text-[var(--color-text-gray)] min-w-0">
                    {isRecruiter ? (
                        <span className="font-medium">{job.applicantsCount} Applicants</span>
                    ) : (
                        <span className="font-medium">&nbsp;</span>
                    )}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                            <Hourglass size={14} className="shrink-0" />
                            <span className="truncate">{deadlineLabel}</span>
                        </div>
                        <div className="flex items-center gap-1.5 min-w-0">
                            <Calendar size={14} className="shrink-0" />
                            <span className="truncate">Posted {postedDate}</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={toggleSave}
                        className="group relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg bg-white transition duration-300 hover:-translate-y-0.5 hover:shadow-sm"
                        aria-label={isSaved ? 'Unsave job' : 'Save job'}
                        aria-pressed={isSaved}
                    >
                        <Bookmark
                            size={18}
                            color={isSaved ? '#111827' : 'currentColor'}
                            fill={isSaved ? '#FACC15' : 'none'}
                            strokeWidth={2.4}
                            className={`relative z-10 transition-all duration-300 ${isSaved ? 'scale-105' : 'scale-100'}`}
                        />
                    </button>
                    <Link to={`/jobs/${job._id}`} className="rounded-lg border border-[var(--color-light-gray)] p-2 text-[var(--color-text-gray)] transition hover:-translate-y-0.5 hover:text-[var(--color-primary)] hover:shadow-sm" aria-label="View job">
                        <ExternalLink size={18} />
                    </Link>
                    {isRecruiter ? (
                        <span className="inline-flex items-center whitespace-nowrap rounded-lg bg-amber-50 px-4 py-2 text-sm font-medium text-amber-700">Recruiters cannot apply</span>
                    ) : (
                        <button 
                            onClick={handleApply}
                            disabled={isApplied || applyMutation.isPending}
                            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 font-medium transition ${
                                isApplied 
                                ? 'bg-green-50 text-green-700 cursor-not-allowed' 
                                : 'bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-dark)]'
                            }`}
                        >
                            {isApplied ? <><CheckCircle size={18} /> Applied</> : (applyMutation.isPending ? 'Applying...' : 'Quick Apply')}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default JobCard;
