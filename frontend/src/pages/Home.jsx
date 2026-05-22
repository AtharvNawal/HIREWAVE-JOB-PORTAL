import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BadgeCheck, Clock3, ShieldCheck, UsersRound } from 'lucide-react';

const stats = [
    ['1 minute', 'average application flow'],
    ['Realtime', 'recruiter applicant updates'],
    ['PLM ready', 'training and engineering roles']
];

const faqs = [
    ['Is HireWave only for ExpertPLM?', 'HireWave is branded for ExpertPLM and supports ExpertPLM training, placement, recruiter, and partner hiring workflows.'],
    ['Can a seeker apply without a complete profile?', 'No. HireWave asks seekers to complete the profile once so every future application can be one-click.'],
    ['Does resume parsing replace manual editing?', 'No. It autofills likely fields, then the seeker reviews and edits before saving.']
];

const Home = () => {
    return (
        <div className="space-y-16">
            <section className="relative grid min-h-[72vh] items-center gap-10 overflow-hidden rounded-[2rem] bg-gradient-to-br from-white via-blue-50 to-emerald-50 p-6 lg:grid-cols-[1.05fr_0.95fr] lg:p-10">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.14),transparent_28%)]" />
                <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
                    <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-sm font-semibold text-[var(--color-primary)]">
                        <BadgeCheck size={16} /> Siemens Teamcenter PLM training partner hiring portal
                    </p>
                    <h1 className="max-w-3xl text-4xl font-bold leading-tight text-[var(--color-navy)] sm:text-5xl">
                        HireWave
                    </h1>
                    <p className="mt-5 max-w-2xl text-lg leading-8 text-[var(--color-text-gray)]">
                        A fast, professional job application platform for ExpertPLM students, recruiters, and partner companies. Search roles, parse resumes, apply quickly, and track hiring in real time.
                    </p>
                    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                        <Link to="/jobs" className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--color-primary)] px-5 py-3 font-semibold text-white transition hover:bg-[var(--color-primary-dark)]">
                            Find Jobs <ArrowRight size={18} />
                        </Link>
                        <Link to="/register" className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--color-light-gray)] bg-[var(--color-white)] px-5 py-3 font-semibold text-[var(--color-navy)] transition hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]">
                            Create Account
                        </Link>
                    </div>
                </motion.div>

                        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45, delay: 0.1 }} className="rounded-2xl border border-[var(--color-light-gray)] bg-[var(--color-white)]/90 p-5 shadow-sm backdrop-blur-sm">
                    <div className="rounded-xl bg-[var(--color-bg-base)] p-4">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <p className="text-sm font-semibold text-[var(--color-text-gray)]">Live hiring board</p>
                                <h2 className="text-xl font-bold text-[var(--color-navy)]">Teamcenter PLM Developer</h2>
                            </div>
                            <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700">Active</span>
                        </div>
                        {['Resume parsed', 'Profile complete', 'Applied instantly'].map((item, index) => (
                            <div key={item} className="mb-3 flex items-center gap-3 rounded-lg bg-[var(--color-white)] p-3">
                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 font-bold text-[var(--color-primary)]">{index + 1}</span>
                                <span className="font-medium text-[var(--color-navy)]">{item}</span>
                            </div>
                        ))}
                    </div>
                </motion.div>
            </section>

            <section className="grid gap-4 rounded-2xl bg-[var(--color-white)]/90 p-5 shadow-sm sm:grid-cols-3 backdrop-blur-sm">
                {stats.map(([value, label]) => (
                    <div key={value} className="rounded-xl border border-gray-100 p-5">
                        <p className="text-2xl font-bold text-[var(--color-primary)]">{value}</p>
                        <p className="text-sm text-[var(--color-text-gray)]">{label}</p>
                    </div>
                ))}
            </section>

            <section id="about" className="grid gap-5 lg:grid-cols-3">
                {[
                    [Clock3, 'Fast seeker flow', 'Resume parsing, profile autofill, saved jobs, and one-click applications reduce friction.'],
                    [UsersRound, 'Recruiter dashboard', 'Applicant filters, hiring funnel counts, status actions, and realtime application drops.'],
                    [ShieldCheck, 'Secure foundation', 'JWT auth, refresh cookies, validation, sanitization, rate limiting, and role-based APIs.']
                ].map(([Icon, title, body]) => (
                    <motion.div key={title} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-white)] p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                        <Icon className="mb-4 text-[var(--color-primary)]" size={28} />
                        <h3 className="text-lg font-bold text-[var(--color-navy)]">{title}</h3>
                        <p className="mt-2 text-sm leading-6 text-[var(--color-text-gray)]">{body}</p>
                    </motion.div>
                ))}
            </section>

            <section className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-xl bg-[var(--color-white)] p-6 shadow-sm">
                    <h2 className="text-2xl font-bold text-[var(--color-navy)]">Built for ExpertPLM</h2>
                    <p className="mt-3 leading-7 text-[var(--color-text-gray)]">
                        ExpertPLM Technologies provides Teamcenter UA PLM training, PLM development, implementation, testing, and corporate training. HireWave keeps that ecosystem connected with students and recruiters.
                    </p>
                </div>
                <div id="contact" className="rounded-xl bg-[var(--color-white)] p-6 shadow-sm">
                    <h2 className="text-2xl font-bold text-[var(--color-navy)]">Contact</h2>
                    <p className="mt-3 text-[var(--color-text-gray)]">For placement partnerships, training hiring drives, and recruiter onboarding, use HireWave as the central application hub.</p>
                    <div className="mt-5 flex flex-wrap gap-3">
                        <Link to="/register" className="rounded-lg bg-[var(--color-primary)] px-4 py-2 font-semibold text-white">Start hiring</Link>
                        <Link to="/jobs" className="rounded-lg border border-[var(--color-light-gray)] px-4 py-2 font-semibold text-[var(--color-navy)]">Browse openings</Link>
                    </div>
                </div>
            </section>

            <section className="rounded-xl bg-[var(--color-white)] p-6 shadow-sm">
                <h2 className="text-2xl font-bold text-[var(--color-navy)]">FAQ</h2>
                <div className="mt-5 grid gap-4 lg:grid-cols-3">
                    {faqs.map(([q, a]) => (
                        <div key={q} className="rounded-lg border border-gray-100 p-4">
                            <p className="font-semibold text-[var(--color-navy)]">{q}</p>
                            <p className="mt-2 text-sm leading-6 text-[var(--color-text-gray)]">{a}</p>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
};

export default Home;
