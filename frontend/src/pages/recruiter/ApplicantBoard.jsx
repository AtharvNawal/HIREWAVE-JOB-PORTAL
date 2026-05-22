import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, Link } from 'react-router-dom';
import api from '../../api/axios';
import { Loader2, ArrowLeft, Mail, Phone, ExternalLink, Search, FileText } from 'lucide-react';
import toast from 'react-hot-toast';

const ApplicantBoard = () => {
    const { jobId } = useParams();
    const queryClient = useQueryClient();
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');

    const { data: responseData, isLoading, error } = useQuery({
        queryKey: ['job-applicants', jobId, statusFilter],
        queryFn: async () => {
            const res = await api.get(`/applications/jobs/${jobId}`, { params: { status: statusFilter || undefined } });
            return res.data;
        }
    });

    const downloadResume = async (applicationId) => {
        try {
            const res = await api.get(`/applications/${applicationId}/resume`, { responseType: 'blob' });
            const fileName = (res.headers['content-disposition'] || '').match(/filename="?([^";]+)"?/i)?.[1] || 'resume';
            const url = URL.createObjectURL(res.data);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to download resume.');
        }
    };

    const updateStatusMutation = useMutation({
        mutationFn: async ({ applicationId, status }) => {
            const res = await api.patch(`/applications/${applicationId}/status`, { status });
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['job-applicants', jobId] });
            toast.success('Applicant status updated!');
        },
        onError: (err) => {
            toast.error(err.response?.data?.message || 'Failed to update status.');
        }
    });

    if (isLoading) return <div className="flex justify-center p-12 text-[var(--color-primary)]"><Loader2 className="animate-spin" size={32} /></div>;
    if (error) return <div className="text-center p-12 text-red-500">Failed to load applicants for this job. You might not have permission.</div>;

    const job = responseData?.data?.job;
    const applicants = (responseData?.data?.applications || []).filter((app) => {
        const profile = app.applicant || {};
        const haystack = `${profile.fullName} ${profile.skills?.join(' ')} ${profile.city} ${profile.state}`.toLowerCase();
        return haystack.includes(search.toLowerCase());
    });

    return (
        <div className="max-w-7xl mx-auto">
            <Link to="/dashboard/recruiter" className="text-[var(--color-primary)] flex items-center gap-2 mb-6 hover:underline font-medium">
                <ArrowLeft size={16} /> Back to Dashboard
            </Link>

            <div className="bg-[var(--color-white)] rounded-xl shadow-sm border border-[var(--color-light-gray)] p-6 mb-8">
                <h1 className="text-2xl font-bold text-[var(--color-navy)] mb-1">Applicants for: {job?.title}</h1>
                <p className="text-[var(--color-text-gray)]">Total applied: <span className="font-bold text-[var(--color-navy)]">{applicants.length}</span></p>
                <div className="mt-5 grid gap-3 md:grid-cols-[1fr_220px]">
                    <div className="relative">
                        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-gray)]" />
                        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, skill, or location" className="w-full rounded-lg border border-[var(--color-light-gray)] py-3 pl-10 pr-3 outline-none focus:ring-2 focus:ring-[var(--color-light-blue)]" />
                    </div>
                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-[var(--color-light-gray)] px-3 py-3 outline-none focus:ring-2 focus:ring-[var(--color-light-blue)]">
                        <option value="">All statuses</option>
                        {['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Interviewed', 'Hired', 'Rejected'].map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6">
                {applicants.length === 0 ? (
                    <div className="text-center p-12 bg-[var(--color-white)] rounded-xl border border-[var(--color-light-gray)] shadow-sm">
                        <p className="text-[var(--color-text-gray)] font-medium">No applicants yet. Share your job posting to get more reach!</p>
                    </div>
                ) : (
                    applicants.map((app) => {
                        const profile = app.applicant;
                        return (
                            <div key={app._id} className="bg-[var(--color-white)] rounded-xl shadow-sm border border-[var(--color-light-gray)] p-6 flex flex-col md:flex-row gap-6 items-start md:items-center">
                                {/* Profile Info */}
                                <div className="flex-1">
                                    <h3 className="text-xl font-bold text-[var(--color-navy)] mb-1">{profile.fullName}</h3>
                                    <div className="flex flex-wrap gap-4 text-sm text-[var(--color-text-gray)] mb-4">
                                        {profile.email && <span className="flex items-center gap-1"><Mail size={14} /> {profile.email}</span>}
                                        {profile.phone && <span className="flex items-center gap-1"><Phone size={14} /> {profile.phone}</span>}
                                        {(profile.city || profile.state) && <span>{profile.city}{profile.city && profile.state ? ', ' : ''}{profile.state}</span>}
                                        {profile.education?.collegeGPA && <span>GPA {profile.education.collegeGPA}</span>}
                                    </div>
                                    
                                    <div className="flex flex-wrap gap-2 mb-4">
                                        {profile.skills?.slice(0, 6).map((skill, i) => (
                                            <span key={i} className="px-2 py-1 bg-blue-50 text-[var(--color-primary)] text-xs rounded-md font-medium">
                                                {skill}
                                            </span>
                                        ))}
                                    </div>

                                    <div className="flex gap-4">
                                        {app.resumeData && (
                                            <button onClick={() => downloadResume(app._id)} className="text-sm font-medium text-[var(--color-primary)] hover:underline flex items-center gap-1">
                                                <ExternalLink size={14} /> Open Attached Resume
                                            </button>
                                        )}
                                        {!app.resumeData && app.resumeUrlAtTimeOfApplication && app.resumeUrlAtTimeOfApplication !== 'Standard Profile Used' && (
                                            <span className="text-sm font-medium text-[var(--color-text-gray)] flex items-center gap-1">
                                                <FileText size={14} /> {app.resumeUrlAtTimeOfApplication}
                                            </span>
                                        )}
                                        {profile.urls?.github && (
                                            <a href={profile.urls.github} target="_blank" rel="noreferrer" className="text-sm font-medium text-gray-700 hover:text-black flex items-center gap-1">
                                                <ExternalLink size={14} /> GitHub
                                            </a>
                                        )}
                                        {profile.urls?.linkedin && (
                                            <a href={profile.urls.linkedin} target="_blank" rel="noreferrer" className="text-sm font-medium text-blue-700 hover:text-blue-900 flex items-center gap-1">
                                                <ExternalLink size={14} /> LinkedIn
                                            </a>
                                        )}
                                    </div>
                                </div>

                                {/* ATS Actions & Status */}
                                <div className="flex flex-col gap-3 min-w-[200px] border-t md:border-t-0 md:border-l border-[var(--color-light-gray)] pt-4 md:pt-0 md:pl-6">
                                    <p className="text-sm font-medium text-[var(--color-text-gray)]">Current Status:</p>
                                    <div className="flex items-center gap-2">
                                        <select 
                                            className="w-full bg-[var(--color-bg-base)] border border-[var(--color-light-gray)] rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
                                            value={app.status || 'Applied'}
                                            onChange={(e) => updateStatusMutation.mutate({ applicationId: app._id, status: e.target.value })}
                                            disabled={updateStatusMutation.isPending}
                                        >
                                            <option value="Applied">Applied</option>
                                            <option value="Under Review">Under Review</option>
                                            <option value="Shortlisted">Shortlisted</option>
                                            <option value="Interview Scheduled">Interview Scheduled</option>
                                            <option value="Interviewed">Interviewed</option>
                                            <option value="Hired">Hired</option>
                                            <option value="Rejected">Rejected</option>
                                        </select>
                                    </div>
                                    <p className="text-xs text-[var(--color-text-gray)] mt-2">
                                        Applied on {new Date(app.createdAt).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
};

export default ApplicantBoard;
