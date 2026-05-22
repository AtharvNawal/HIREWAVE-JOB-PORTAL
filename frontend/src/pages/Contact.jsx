import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { Mail, MapPin, PhoneCall, Send } from 'lucide-react';

const Contact = () => {
    const { register, handleSubmit, reset } = useForm();

    const onSubmit = async (data) => {
        try {
            await api.post('/contact', data);
            toast.success('Thanks. We received your message.');
            reset();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Unable to send your message.');
        }
    };

    return (
        <div className="mx-auto max-w-6xl space-y-10">
            <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="relative overflow-hidden rounded-3xl bg-[#0b1220] px-6 py-12 text-white sm:px-10">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.32),transparent_35%),radial-gradient(circle_at_bottom_left,rgba(34,197,94,0.18),transparent_30%)]" />
                <div className="relative">
                    <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-blue-300">Contact HireWave</p>
                    <h1 className="max-w-2xl text-4xl font-bold leading-tight sm:text-5xl">Talk to the team that connects ExpertPLM talent with hiring managers.</h1>
                    <p className="mt-4 max-w-2xl text-slate-300">Use this page for placement drives, recruiter onboarding, and support. We keep the hiring workflow simple, fast, and structured.</p>
                </div>
            </motion.section>

            <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
                <div className="space-y-4 rounded-2xl border border-[var(--color-light-gray)] bg-[var(--color-white)] p-6 shadow-sm">
                    <ContactCard icon={PhoneCall} title="Phone" body="+91 99750 01439" />
                    <ContactCard icon={Mail} title="Email" body="support@hirewave.co" />
                    <ContactCard icon={MapPin} title="Location" body="ExpertPLM Technologies, Bavdhan, Pune, MH, India" />
                    <div className="pt-2">
                        <Link to="/register" className="inline-flex rounded-lg bg-[var(--color-primary)] px-4 py-3 font-semibold text-white transition hover:bg-[var(--color-primary-dark)]">Start hiring</Link>
                    </div>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="rounded-2xl border border-[var(--color-light-gray)] bg-[var(--color-white)] p-6 shadow-sm">
                    <h2 className="text-2xl font-bold text-[var(--color-navy)]">Send a message</h2>
                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                        <input {...register('name', { required: true })} className="input" placeholder="Your name" />
                        <input {...register('email', { required: true })} type="email" className="input" placeholder="Your email" />
                        <input {...register('organization')} className="input md:col-span-2" placeholder="Company or institute" />
                        <textarea {...register('message', { required: true })} rows={6} className="input md:col-span-2" placeholder="How can we help?" />
                    </div>
                    <button type="submit" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-5 py-3 font-semibold text-white transition hover:bg-[var(--color-primary-dark)]"><Send size={16} /> Submit inquiry</button>
                </form>
            </section>
        </div>
    );
};

const ContactCard = ({ icon: Icon, title, body }) => (
    <div className="flex items-start gap-4 rounded-xl border border-gray-100 bg-[var(--color-bg-base)] p-4">
        <div className="rounded-lg bg-[var(--color-white)] p-3 text-[var(--color-primary)] shadow-sm">
            <Icon size={20} />
        </div>
        <div>
            <p className="font-semibold text-[var(--color-navy)]">{title}</p>
            <p className="mt-1 text-sm text-[var(--color-text-gray)]">{body}</p>
        </div>
    </div>
);

export default Contact;