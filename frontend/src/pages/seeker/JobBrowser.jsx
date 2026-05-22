import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../api/axios';
import JobCard from '../../components/seeker/JobCard';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { Filter, Loader2, X } from 'lucide-react';

const JobBrowser = () => {
    const [page, setPage] = useState(1);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [filters, setFilters] = useState({ search: '', jobType: '', location: '', skills: '' });

    const { data: jobsResponse, isLoading, error } = useQuery({
        queryKey: ['jobs', page, filters],
        queryFn: async () => {
            const res = await api.get('/jobs', {
                params: {
                    page,
                    search: filters.search || undefined,
                    jobType: filters.jobType || undefined,
                    location: filters.location || undefined,
                    skills: filters.skills || undefined
                }
            });
            return res.data;
        },
        placeholderData: (previous) => previous
    });

    const applyFilters = () => {
        setPage(1);
        setFiltersOpen(false);
    };

    const clearFilters = () => {
        setFilters({ search: '', jobType: '', location: '', skills: '' });
        setPage(1);
        setFiltersOpen(false);
    };

    return (
        <div className="max-w-7xl mx-auto">
            <section className="relative mb-8 overflow-visible rounded-[2rem] bg-gradient-to-br from-[#0b1220] via-[#13213a] to-[#1f3b67] px-6 py-8 text-white shadow-lg sm:px-8 sm:py-10">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(96,165,250,0.18),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(20,184,166,0.16),transparent_25%)]" />
                <div className="relative flex flex-col gap-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="max-w-2xl">
                            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Find your next opportunity</h1>
                            <p className="mt-3 text-base text-slate-200 sm:text-lg">Browse active openings and apply with a clean, focused experience.</p>
                        </div>

                        <div className="relative self-end lg:self-auto">
                            <button
                                type="button"
                                onClick={() => setFiltersOpen((open) => !open)}
                                className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-white)]/12 px-4 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-[var(--color-white)]/20 shadow-sm"
                            >
                                <Filter size={18} /> Filters
                            </button>
                        </div>
                    </div>

                    {filtersOpen && (
                        <div className="absolute right-6 top-24 z-30 w-[min(92vw,420px)] rounded-2xl border border-white/10 bg-[var(--color-white)] p-5 text-[var(--color-navy)] shadow-2xl sm:right-8 sm:top-24">
                            <div className="mb-4 flex items-center justify-between">
                                <h2 className="text-lg font-bold">Filter jobs</h2>
                                <button type="button" onClick={() => setFiltersOpen(false)} className="rounded-full p-2 text-[var(--color-text-gray)] transition hover:bg-[var(--color-bg-base)]">
                                    <X size={16} />
                                </button>
                            </div>

                            <div className="space-y-3">
                                <input value={filters.search} onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))} placeholder="Search keywords" className="input" />
                                <select value={filters.jobType} onChange={(e) => setFilters((prev) => ({ ...prev, jobType: e.target.value }))} className="input bg-[var(--color-white)]">
                                    <option value="">All job types</option>
                                    {['Internship', 'Apprenticeship', 'Full-Time', 'Part-Time', 'Remote', 'Hybrid', 'On-site'].map((type) => <option key={type} value={type}>{type}</option>)}
                                </select>
                                <input value={filters.location} onChange={(e) => setFilters((prev) => ({ ...prev, location: e.target.value }))} placeholder="Location" className="input" />
                                <input value={filters.skills} onChange={(e) => setFilters((prev) => ({ ...prev, skills: e.target.value }))} placeholder="Skills" className="input" />
                            </div>

                            <div className="mt-5 flex items-center justify-between gap-3">
                                <button type="button" onClick={clearFilters} className="rounded-lg border border-[var(--color-light-gray)] px-4 py-2 text-sm font-semibold text-[var(--color-navy)] transition hover:bg-[var(--color-bg-base)]">
                                    Clear
                                </button>
                                <button type="button" onClick={applyFilters} className="rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--color-primary-dark)]">
                                    Apply filters
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </section>

            <div className="grid grid-cols-1 gap-6">
                {isLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} className="rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-white)] p-4">
                                <div className="mb-3 flex items-center justify-between">
                                    <Skeleton className="h-6 w-36" />
                                    <Skeleton className="h-5 w-12" />
                                </div>
                                <Skeleton className="h-4 w-3/4 mb-2" />
                                <Skeleton className="h-4 w-1/2 mb-4" />
                                <div className="mt-4 flex items-center justify-between">
                                    <Skeleton className="h-8 w-24" />
                                    <Skeleton className="h-8 w-16" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : error ? (
                    <div className="text-center p-12 text-red-500 bg-red-50 rounded-xl">
                        Failed to load jobs. Please try again.
                    </div>
                ) : jobsResponse?.data?.jobs?.length === 0 ? (
                    <EmptyState title="No jobs found" description="Please check back later or try adjusting filters." ctaText="Browse All Jobs" ctaTo="/jobs" />
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {jobsResponse?.data?.jobs.map((job) => (
                            <JobCard key={job._id} job={job} />
                        ))}
                    </div>
                )}
            </div>

            {jobsResponse?.pagination?.pages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-3">
                    <button disabled={page === 1} onClick={() => setPage((prev) => prev - 1)} className="rounded-lg border border-[var(--color-light-gray)] bg-[var(--color-white)] px-4 py-2 font-medium transition hover:-translate-y-0.5 hover:shadow-sm disabled:opacity-50">Previous</button>
                    <span className="text-sm font-semibold text-[var(--color-text-gray)]">Page {page} of {jobsResponse.pagination.pages}</span>
                    <button disabled={page === jobsResponse.pagination.pages} onClick={() => setPage((prev) => prev + 1)} className="rounded-lg border border-[var(--color-light-gray)] bg-[var(--color-white)] px-4 py-2 font-medium transition hover:-translate-y-0.5 hover:shadow-sm disabled:opacity-50">Next</button>
                </div>
            )}
        </div>
    );
};

export default JobBrowser;
