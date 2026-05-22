import { useEffect, useState } from 'react';
import api from '../../api/axios';
import { Link } from 'react-router-dom';
import { Briefcase, Users, PlusCircle, LayoutDashboard, PauseCircle, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSocket } from '../../hooks/useSocket';

const Dashboard = () => {
    const [stats, setStats] = useState({ totalJobs: 0, activeJobs: 0, totalApplicants: 0 });
    const [jobs, setJobs] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    
    // Connect Socket.IO for real-time application drops
    const socket = useSocket();

    useEffect(() => {
        if (socket) {
            socket.on('new_application', (data) => {
                // Instantly notify Recruiter
                toast.success(`${data.applicantName} just applied for ${data.jobTitle}.`, { duration: 5000 });

                // Optimistically increment the total overall applicants
                setStats(prev => ({ ...prev, totalApplicants: prev.totalApplicants + 1 }));

                // Optimistically increment the applicant count for the specific job in the active table
                setJobs(prevJobs => prevJobs.map(j => {
                    if (j.title === data.jobTitle) {
                        return { ...j, applicantsCount: j.applicantsCount + 1 };
                    }
                    return j;
                }));
            });
        }
        
        return () => {
            if (socket) {
                socket.off('new_application');
            }
        };
    }, [socket]);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                // Fetch stats
                const statRes = await api.get('/recruiter/analytics');
                setStats(statRes.data.data);

                // Fetch recent jobs
                const jobRes = await api.get('/jobs/me');
                setJobs(jobRes.data.data.jobs);
            } catch {
                toast.error("Failed to load dashboard analytics");
            } finally {
                setIsLoading(false);
            }
        };

        fetchDashboardData();
    }, []);

    const updateJobStatus = async (jobId, status) => {
        try {
            const res = await api.patch(`/jobs/${jobId}/status`, { status });
            setJobs((prev) => prev.map((job) => job._id === jobId ? res.data.data.job : job));
            toast.success(`Job marked ${status}.`);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to update job.');
        }
    };

    if (isLoading) return <div className="text-center p-12">Loading Dashboard...</div>;

    return (
        <div>
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-[var(--color-navy)]">Recruiter Dashboard</h1>
                    <p className="text-[var(--color-text-gray)]">Manage your job postings and applicants.</p>
                </div>
                <div className="flex gap-3">
                    <Link to="/recruiter/profile" className="border border-[var(--color-light-gray)] bg-[var(--color-white)] text-[var(--color-navy)] px-4 py-2 rounded-md hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition">
                        Edit Profile
                    </Link>
                    <Link to="/jobs/post" className="bg-[var(--color-primary)] text-white px-4 py-2 rounded-md hover:bg-[var(--color-primary-dark)] flex gap-2 items-center transition">
                        <PlusCircle size={20} />
                        Post New Job
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-5 mb-8">
                <div className="bg-[var(--color-white)] p-6 rounded-xl border border-[var(--color-light-gray)] shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-blue-100 text-[var(--color-primary)] rounded-lg">
                        <Briefcase size={28} />
                    </div>
                    <div>
                        <p className="text-[var(--color-text-gray)] text-sm font-medium">Active Jobs</p>
                        <p className="text-2xl font-bold">{stats.activeJobs}</p>
                    </div>
                </div>
                <div className="bg-[var(--color-white)] p-6 rounded-xl border border-[var(--color-light-gray)] shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-teal-100 text-[var(--color-accent)] rounded-lg">
                        <LayoutDashboard size={28} />
                    </div>
                    <div>
                        <p className="text-[var(--color-text-gray)] text-sm font-medium">Total Jobs Posted</p>
                        <p className="text-2xl font-bold">{stats.totalJobs}</p>
                    </div>
                </div>
                <div className="bg-[var(--color-white)] p-6 rounded-xl border border-[var(--color-light-gray)] shadow-sm flex items-center gap-4 relative overflow-hidden">
                    {/* Add a pulse effect wrapper if stats jump */}
                    <div className="p-3 bg-purple-100 text-purple-600 rounded-lg z-10">
                        <Users size={28} />
                    </div>
                    <div className="z-10 relative">
                        <p className="text-[var(--color-text-gray)] text-sm font-medium">Total Applicants</p>
                        <p className="text-2xl font-bold">{stats.totalApplicants || jobs.reduce((acc, curr) => acc + curr.applicantsCount, 0)}</p>
                    </div>
                </div>
                {['newApplicants', 'shortlisted', 'interviewed'].map((key) => (
                    <div key={key} className="bg-[var(--color-white)] p-5 rounded-xl border border-[var(--color-light-gray)] shadow-sm">
                        <p className="text-[var(--color-text-gray)] text-sm font-medium capitalize">{key.replace(/([A-Z])/g, ' $1')}</p>
                        <p className="text-2xl font-bold">{stats.funnel?.[key] || 0}</p>
                    </div>
                ))}
            </div>

            <h2 className="text-xl font-bold text-[var(--color-navy)] mb-4">Recent Job Postings</h2>
            <div className="bg-[var(--color-white)] border border-[var(--color-light-gray)] rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-[var(--color-bg-base)] border-b border-[var(--color-light-gray)]">
                            <th className="p-4 font-medium text-[var(--color-text-gray)]">Job Title</th>
                            <th className="p-4 font-medium text-[var(--color-text-gray)]">Type</th>
                            <th className="p-4 font-medium text-[var(--color-text-gray)]">Status</th>
                            <th className="p-4 font-medium text-[var(--color-text-gray)]">Applicants</th>
                            <th className="p-4 font-medium text-[var(--color-text-gray)] text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {jobs.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="p-8 text-center text-[var(--color-text-gray)]">
                                    No jobs posted yet. Click "Post New Job" to get started.
                                </td>
                            </tr>
                        ) : (
                            jobs.map((job) => (
                                <tr key={job._id} className="border-b border-[var(--color-light-gray)] hover:bg-[var(--color-bg-base)] transition">
                                    <td className="p-4 font-medium">{job.title}</td>
                                    <td className="p-4 text-[var(--color-text-gray)] whitespace-nowrap">{job.jobType}</td>
                                    <td className="p-4">
                                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${job.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                                            {job.status}
                                        </span>
                                    </td>
                                    <td className="p-4 font-medium">
                                        <span className="bg-purple-100 text-purple-700 px-2.5 py-1 rounded-full text-sm">
                                            {job.applicantsCount}
                                        </span>
                                    </td>
                                    <td className="p-4 text-right">
                                        <div className="flex justify-end gap-2">
                                            <button
                                                title={job.status === 'Paused' ? 'Resume hiring' : 'Pause hiring'}
                                                onClick={() => updateJobStatus(job._id, job.status === 'Paused' ? 'Active' : 'Paused')}
                                                className="rounded-lg border border-[var(--color-light-gray)] p-2 text-[var(--color-text-gray)] transition hover:-translate-y-0.5 hover:shadow-sm hover:text-yellow-600"
                                            >
                                                {job.status === 'Paused' ? <CheckCircle2 size={16} /> : <PauseCircle size={16} />}
                                            </button>
                                            <button title="Activate hiring" onClick={() => updateJobStatus(job._id, 'Active')} className="rounded-lg border border-[var(--color-light-gray)] p-2 text-[var(--color-text-gray)] hover:text-green-600"><CheckCircle2 size={16} /></button>
                                            <button title="Close opening" onClick={() => updateJobStatus(job._id, 'Closed')} className="rounded-lg border border-[var(--color-light-gray)] p-2 text-[var(--color-text-gray)] hover:text-red-600"><XCircle size={16} /></button>
                                            <Link to={`/jobs/${job._id}/edit`} className="text-[var(--color-primary)] hover:underline text-sm font-medium self-center">Edit</Link>
                                            <Link to={`/jobs/${job._id}/applicants`} className="text-[var(--color-primary)] hover:underline text-sm font-medium self-center">Applicants</Link>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default Dashboard;
