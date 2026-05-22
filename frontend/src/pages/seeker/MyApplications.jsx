import { useQuery } from '@tanstack/react-query';
import api from '../../api/axios';
import { Loader2, Briefcase, MapPin, Building, Calendar, CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

const MyApplications = () => {
    const { data: applicationsResponse, isLoading, error } = useQuery({
        queryKey: ['my-applications'],
        queryFn: async () => {
            const res = await api.get('/applications/me');
            return res.data;
        }
    });

    if (isLoading) return <div className="flex justify-center p-12 text-[var(--color-primary)]"><Loader2 className="animate-spin" size={32} /></div>;
    if (error) return <div className="text-center p-12 text-red-500">Failed to load your applications.</div>;

    const applications = applicationsResponse?.data?.applications || [];

    const getStatusColor = (status) => {
        switch(status) {
            case 'Applied': return 'bg-blue-100 text-blue-700';
            case 'Under Review': return 'bg-yellow-100 text-yellow-700';
            case 'Shortlisted': return 'bg-teal-100 text-teal-700';
            case 'Interview Scheduled': return 'bg-purple-100 text-purple-700';
            case 'Interviewed': return 'bg-indigo-100 text-indigo-700';
            case 'Hired': return 'bg-green-100 text-green-700';
            case 'Rejected': return 'bg-red-100 text-red-700';
            default: return 'bg-gray-100 text-gray-700';
        }
    };

    return (
        <div className="max-w-5xl mx-auto">
            <div className="bg-[var(--color-white)] rounded-xl shadow-sm border border-[var(--color-light-gray)] p-8 mb-8 text-center">
                <h1 className="text-3xl font-bold text-[var(--color-navy)] mb-2">My Applications</h1>
                <p className="text-[var(--color-text-gray)]">Track your job search progress and status updates below.</p>
            </div>

            {applications.length === 0 ? (
                <div className="text-center bg-[var(--color-white)] border border-[var(--color-light-gray)] rounded-xl p-12 shadow-sm">
                    <Briefcase className="mx-auto text-[var(--color-light-gray)] mb-4" size={48} />
                    <h3 className="text-xl font-bold text-[var(--color-navy)] mb-2">You haven't applied to any jobs yet</h3>
                    <p className="text-[var(--color-text-gray)] mb-6">Discover thousands of opportunities and apply with exactly 1-click.</p>
                    <Link to="/jobs" className="bg-[var(--color-primary)] text-white px-6 py-3 rounded-lg font-bold hover:bg-[var(--color-primary-dark)] transition inline-flex items-center gap-2">
                        Browse Jobs
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {applications.map(app => (
                        <div key={app._id} className="bg-[var(--color-white)] border border-[var(--color-light-gray)] rounded-xl p-6 shadow-sm hover:shadow-md transition">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h3 className="text-xl font-bold text-[var(--color-navy)] mb-1">{app.job.title}</h3>
                                    <p className="text-[var(--color-text-gray)] flex items-center gap-1 text-sm font-medium">
                                        <Building size={14} /> {app.job.recruiter?.companyName || 'ExpertPLM Company'}
                                    </p>
                                </div>
                                <span className={`px-3 py-1 text-xs font-bold rounded-full ${getStatusColor(app.status || 'Applied')}`}>
                                    {app.status || 'Applied'}
                                </span>
                            </div>

                            <div className="flex flex-wrap gap-4 text-sm text-[var(--color-text-gray)] mb-6 bg-[var(--color-bg-base)] p-3 rounded-lg">
                                <span className="flex items-center gap-1"><MapPin size={14} /> {app.job.location || 'Remote'}</span>
                                <span className="flex items-center gap-1"><Briefcase size={14} /> {app.job.jobType}</span>
                                <span className="flex items-center gap-1 font-medium text-[var(--color-navy)] whitespace-nowrap"><Calendar size={14} /> Applied: {new Date(app.createdAt).toLocaleDateString()}</span>
                            </div>

                            {/* Additional UX feedback if needed */}
                            {app.status === 'Interview Scheduled' && (
                                <div className="border border-purple-200 bg-purple-50 text-purple-800 p-3 rounded-lg text-sm font-medium flex items-center gap-2">
                                    <CheckCircle size={16} /> Check your email for interview instructions!
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default MyApplications;
