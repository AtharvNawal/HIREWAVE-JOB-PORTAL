import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { Loader2 } from 'lucide-react';

const RecruiterProfile = () => {
    const navigate = useNavigate();
    const { register, handleSubmit, reset } = useForm({
        defaultValues: {
            companyName: '',
            companyPhone: '',
            companyWebsite: '',
            companyDescription: '',
            companySize: '',
            hrName: '',
            hrEmail: ''
        }
    });
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        const loadProfile = async () => {
            try {
                const res = await api.get('/recruiter/profile');
                const profile = res.data.data.profile;
                reset({
                    companyName: profile.companyName || '',
                    companyPhone: profile.companyPhone || '',
                    companyWebsite: profile.companyWebsite || '',
                    companyDescription: profile.companyDescription || '',
                    companySize: profile.companySize || '',
                    hrName: profile.hrName || '',
                    hrEmail: profile.hrEmail || ''
                });
            } catch (error) {
                toast.error(error.response?.data?.message || 'Failed to load recruiter profile.');
                navigate('/dashboard/recruiter');
            } finally {
                setIsLoading(false);
            }
        };

        loadProfile();
    }, [navigate, reset]);

    const onSubmit = async (data) => {
        setIsSaving(true);
        try {
            await api.put('/recruiter/profile', data);
            toast.success('Profile updated successfully!');
            navigate('/dashboard/recruiter');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update profile.');
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) {
        return <div className="flex justify-center p-12 text-[var(--color-primary)]"><Loader2 className="animate-spin" size={28} /></div>;
    }

    return (
        <div className="mx-auto max-w-4xl rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-white)] p-8 shadow-sm">
            <div className="mb-8 border-b pb-6">
                <h1 className="text-3xl font-bold text-[var(--color-navy)]">Edit Recruiter Profile</h1>
                <p className="mt-2 text-[var(--color-text-gray)]">Keep company and contact details up to date for applicants.</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid gap-5 md:grid-cols-2">
                    <input {...register('hrName')} placeholder="HR Name" className="input" />
                    <input {...register('hrEmail')} type="email" placeholder="HR Email" className="input" />
                    <input {...register('companyName', { required: true })} placeholder="Company Name" className="input" />
                    <input {...register('companyPhone')} placeholder="Company Phone" className="input" />
                    <input {...register('companyWebsite')} placeholder="Company Website" className="input" />
                    <select {...register('companySize')} className="input bg-[var(--color-white)]">
                        <option value="">Select company size</option>
                        <option value="Startup (0–10)">Startup (0-10)</option>
                        <option value="Small (11–50)">Small (11-50)</option>
                        <option value="Medium (51–200)">Medium (51-200)</option>
                        <option value="Large (201–1000)">Large (201-1000)</option>
                        <option value="Enterprise (1000+)">Enterprise (1000+)</option>
                    </select>
                    <textarea {...register('companyDescription')} rows={4} placeholder="Company description" className="input md:col-span-2" />
                </div>

                <button type="submit" disabled={isSaving} className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--color-primary)] py-3 font-semibold text-white transition hover:bg-[var(--color-primary-dark)] disabled:opacity-70">
                    {isSaving ? <Loader2 className="animate-spin" /> : 'Save Recruiter Profile'}
                </button>
            </form>
        </div>
    );
};

export default RecruiterProfile;