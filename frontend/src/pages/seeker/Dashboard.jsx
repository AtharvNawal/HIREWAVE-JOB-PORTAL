import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { motion } from 'framer-motion';
import CountUp from '../../components/ui/CountUp';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, Briefcase, FileCheck2, Sparkles, ArrowRight } from 'lucide-react';
import api from '../../api/axios';
import JobCard from '../../components/seeker/JobCard';
import { useAuthStore } from '../../store/useAuthStore';

const SeekerDashboard = () => {
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const user = useAuthStore((state) => state.user);
    const profileSectionRefs = useMemo(() => ({
        recentApplications: 'recent-applications',
        savedJobs: 'saved-jobs',
        profileCompletion: 'profile-completion'
    }), []);
    const { data, isLoading, error, isFetching, dataUpdatedAt } = useQuery({
        queryKey: ['seeker-dashboard'],
        queryFn: async () => {
            const res = await api.get('/seeker/dashboard');
            return res.data.data;
        },
        placeholderData: () => queryClient.getQueryData(['seeker-dashboard']),
        refetchInterval: 30000,
        refetchOnWindowFocus: true,
        staleTime: 120000
    });

    const dashboard = data ?? {};
    const applications = Array.isArray(dashboard.applications) ? dashboard.applications : [];
    const recommendedJobs = Array.isArray(dashboard.recommendedJobs) ? dashboard.recommendedJobs : [];
    const savedJobs = Array.isArray(dashboard.savedJobs) ? dashboard.savedJobs : [];
    const savedJobIds = useMemo(() => new Set(savedJobs.map((job) => job._id)), [savedJobs]);

    if (isLoading) {
        return (
            <div className="space-y-6">
                <div className="h-32 rounded-2xl bg-gradient-to-r from-white to-blue-50 animate-pulse" />
                <div className="grid gap-5 md:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, index) => <div key={index} className="h-28 rounded-xl bg-[var(--color-white)] animate-pulse" />)}
                </div>
                <div className="h-64 rounded-2xl bg-[var(--color-white)] animate-pulse" />
                <div className="h-72 rounded-2xl bg-[var(--color-white)] animate-pulse" />
            </div>
        );
    }

    const scrollToBlock = (id) => {
        const node = document.getElementById(id);
        if (node) node.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    if (error) return <div className="rounded-xl bg-red-50 p-8 text-center text-red-600">Unable to load seeker dashboard.</div>;

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }} className="space-y-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    {/* <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                        <span className={`h-2.5 w-2.5 rounded-full ${isFetching ? 'animate-pulse bg-amber-500' : 'bg-emerald-500'}`} />
                        {isFetching ? 'Syncing live dashboard' : ''} 
                        Live dashboard
                    </div> */}
                    <h1 className="text-3xl font-bold text-[var(--color-navy)]">{user?.name || user?.fullName || 'Job Seeker'}&apos;s Dashboard</h1>
                    <p className="mt-2 text-[var(--color-text-gray)]">Track applications, resume readiness, saved jobs, and recommended roles.</p>
                </div>
                <div className="flex items-center gap-3">
                    <Link to="/applications" className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-light-gray)] bg-[var(--color-white)] px-4 py-2 font-semibold text-[var(--color-navy)] transition hover:-translate-y-0.5 hover:shadow-sm">
                        View applications <ArrowRight size={16} />
                    </Link>
                    <Link to="/complete-profile" className="inline-flex items-center justify-center rounded-lg border border-[var(--color-primary)] px-4 py-2 font-semibold text-[var(--color-primary)] transition hover:-translate-y-0.5 hover:bg-blue-50">
                        Edit Profile
                    </Link>
                </div>
            </div>

            <div className="grid gap-5 md:grid-cols-4">
                <Stat icon={Briefcase} label="Applied Jobs" value={applications.length} accent="from-blue-50 to-blue-100" delay={0} onClick={() => scrollToBlock(profileSectionRefs.recentApplications)} />
                <Stat icon={Bookmark} label="Saved Jobs" value={savedJobs.length} accent="from-violet-50 to-violet-100" delay={0.04} onClick={() => scrollToBlock(profileSectionRefs.savedJobs)} />
                <Stat icon={FileCheck2} label="Resume Status" value={dashboard.resumeStatus || 'Missing'} accent="from-emerald-50 to-emerald-100" delay={0.08} subtext={dashboard.resumeLastUpdatedAt ? `Updated ${new Date(dashboard.resumeLastUpdatedAt).toLocaleDateString()}` : 'No resume stored yet'} />
                <Stat icon={Sparkles} label="Profile Completion" value={`${dashboard.profileCompletion ?? 0}%`} accent="from-amber-50 to-amber-100" delay={0.12} onClick={() => navigate('/complete-profile')} />
            </div>

            <motion.section id={profileSectionRefs.recentApplications} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.05 }} className="rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-white)] p-5 shadow-sm scroll-mt-24">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-xl font-bold text-[var(--color-navy)]">Recent Applications</h2>
                    <Link to="/applications" className="text-sm font-semibold text-[var(--color-primary)]">View all</Link>
                </div>
                <div className="grid gap-3">
                    {applications.length ? applications.map((app) => (
                        <motion.div key={app._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                            <Link to={`/jobs/${app.job?._id}`} className="flex items-center justify-between rounded-lg bg-[var(--color-bg-base)] p-4 transition hover:-translate-y-0.5 hover:bg-[var(--color-white)] hover:shadow-sm">
                                <div className="min-w-0">
                                    <p className="truncate font-semibold text-[var(--color-navy)]">{app.job?.title}</p>
                                    <p className="truncate text-sm text-[var(--color-text-gray)]">{app.job?.recruiter?.companyName || 'Hiring partner'}</p>
                                </div>
                                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[var(--color-primary)]">{app.status}</span>
                            </Link>
                        </motion.div>
                    )) : <p className="py-8 text-center text-[var(--color-text-gray)]">No applications yet. Browse jobs to begin.</p>}
                </div>
            </motion.section>

            <motion.section id={profileSectionRefs.savedJobs} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.08 }} className="rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-white)] p-5 shadow-sm scroll-mt-24">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-xl font-bold text-[var(--color-navy)]">Saved Jobs</h2>
                    <span className="text-sm font-semibold text-[var(--color-primary)]">{savedJobs.length} saved</span>
                </div>
                <div className="grid gap-3">
                    {savedJobs.length ? savedJobs.map((job) => (
                        <motion.div key={job._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                            <Link to={`/jobs/${job._id}`} className="flex items-center justify-between rounded-lg bg-[var(--color-bg-base)] p-4 transition hover:-translate-y-0.5 hover:bg-[var(--color-white)] hover:shadow-sm">
                                <div className="min-w-0">
                                    <p className="truncate font-semibold text-[var(--color-navy)]">{job.title}</p>
                                    <p className="truncate text-sm text-[var(--color-text-gray)]">{job.recruiter?.companyName || 'Hiring partner'}</p>
                                </div>
                                <div className="ml-3 flex shrink-0 items-center gap-2 text-xs font-bold text-[var(--color-primary)]">
                                    <Bookmark size={14} />
                                    Saved
                                </div>
                            </Link>
                        </motion.div>
                    )) : <p className="py-8 text-center text-[var(--color-text-gray)]">No saved jobs yet. Use the bookmark icon on a job to save it here.</p>}
                </div>
            </motion.section>

            <section>
                <div className="mb-4 flex items-center justify-between gap-4">
                    <h2 className="text-xl font-bold text-[var(--color-navy)]">Recommendations</h2>
                    <p className="text-xs font-medium text-[var(--color-text-gray)]">
                        {dataUpdatedAt ? `Last updated ${new Date(dataUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Updating live'}
                    </p>
                </div>
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {recommendedJobs.length ? recommendedJobs.map((job, index) => (
                        <motion.div key={job._id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: index * 0.04 }}>
                            <JobCard job={job} savedJobIds={savedJobIds} />
                        </motion.div>
                    )) : (
                        <div className="rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-white)] p-8 text-center text-[var(--color-text-gray)] md:col-span-3">Add more skills and preferences to improve recommendations.</div>
                    )}
                </div>
            </section>
        </motion.div>
    );
};

const Stat = ({ icon: Icon, label, value, subtext, accent, delay = 0, onClick }) => (
    <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay }}
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onKeyDown={onClick ? (event) => (event.key === 'Enter' || event.key === ' ' ? onClick() : null) : undefined}
        className={`min-h-[150px] rounded-xl border border-[var(--color-light-gray)] bg-gradient-to-br ${accent || 'from-[var(--color-white)] to-[var(--color-white)]'} p-5 shadow-sm transition ${onClick ? 'cursor-pointer hover:-translate-y-1 hover:shadow-md' : ''}`}
    >
        <Icon className="mb-4 text-[var(--color-primary)]" size={28} />
        <p className="text-sm font-semibold text-[var(--color-text-gray)]">{label}</p>
        <p className="mt-1 text-2xl font-bold text-[var(--color-navy)]">
            {typeof value === 'number' ? <CountUp end={value} duration={1.2} /> : value}
        </p>
        {subtext && <p className="mt-2 text-xs font-medium text-[var(--color-text-gray)]">{subtext}</p>}
    </motion.div>
);

export default SeekerDashboard;
