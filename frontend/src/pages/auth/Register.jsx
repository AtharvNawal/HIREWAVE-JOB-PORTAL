import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import api from '../../api/axios';

const registerSchema = z.object({
    name: z.string().min(2, 'Name is required'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    role: z.enum(['seeker', 'recruiter'], { required_error: 'Role is required' }),
    companyName: z.string().optional(),
    companyPhone: z.string().optional(),
    companyWebsite: z.string().optional(),
    companyDescription: z.string().optional(),
    companySize: z.string().optional()
});

const Register = () => {
    const navigate = useNavigate();
    const loginUser = useAuthStore(state => state.login);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedRole, setSelectedRole] = useState('seeker');

    const { register, handleSubmit, formState: { errors }, setValue, watch } = useForm({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            role: 'seeker'
        }
    });
    const role = watch('role');

    const [logoFile, setLogoFile] = useState(null);
    const [logoPreview, setLogoPreview] = useState('');

    const recruiterRequired = role === 'recruiter';

    const onSubmit = async (data) => {
        setIsLoading(true);
        try {
            // If recruiter, ensure logo present and send multipart/form-data
            let res;
            if (data.role === 'recruiter') {
                const requiredFields = ['name', 'companyName', 'companyPhone', 'companyWebsite', 'companyDescription', 'companySize'];
                const missing = requiredFields.filter((field) => !String(data[field] || '').trim());
                if (missing.length) {
                    toast.error('Please fill all recruiter details and upload a company logo.');
                    setIsLoading(false);
                    return;
                }
                if (!logoFile) {
                    toast.error('Please upload a company logo for recruiter accounts');
                    setIsLoading(false);
                    return;
                }
                const form = new FormData();
                Object.keys(data).forEach((key) => {
                    if (data[key] !== undefined) form.append(key, data[key]);
                });
                form.append('companyLogo', logoFile);
                res = await api.post('/auth/register', form, { headers: { 'Content-Type': 'multipart/form-data' } });
            } else {
                res = await api.post('/auth/register', data);
            }
            
            // Log user in utilizing the token
            loginUser(res.data.data.user, res.data.token);
            
            toast.success('Registration successful!');
            
            // Redirect based on role completion strategy
            if (data.role === 'seeker') {
                navigate('/complete-profile');
            } else {
                navigate('/dashboard/recruiter');
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Registration failed');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gray-50">
            <div className="max-w-md w-full bg-[var(--color-white)] rounded-2xl shadow-sm border border-[var(--color-light-gray)] p-8">
                <div className="text-center mb-8">
                    <h2 className="text-3xl font-extrabold text-[var(--color-navy)] mb-2">Create an account</h2>
                    <p className="text-[var(--color-text-gray)]">Join HireWave to start your journey.</p>
                </div>

                <div className="flex gap-4 mb-8">
                    <button
                        type="button"
                        onClick={() => {
                            setSelectedRole('seeker');
                            setValue('role', 'seeker');
                        }}
                        className={`flex-1 py-3 rounded-xl font-medium transition border-2 ${
                            selectedRole === 'seeker' 
                            ? 'border-[var(--color-primary)] bg-blue-50 text-[var(--color-primary)]' 
                            : 'border-[var(--color-light-gray)] text-[var(--color-text-gray)] hover:bg-gray-50'
                        }`}
                    >
                        Job Seeker
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setSelectedRole('recruiter');
                            setValue('role', 'recruiter');
                        }}
                        className={`flex-1 py-3 rounded-xl font-medium transition border-2 ${
                            selectedRole === 'recruiter' 
                            ? 'border-[var(--color-accent)] bg-teal-50 text-[var(--color-accent)]' 
                            : 'border-[var(--color-light-gray)] text-[var(--color-text-gray)] hover:bg-gray-50'
                        }`}
                    >
                        Recruiter
                    </button>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-[var(--color-navy)] mb-1">{role === 'recruiter' ? 'HR Name' : 'Full Name'}</label>
                        <input
                            {...register('name')}
                            type="text"
                            className={`w-full px-4 py-3 rounded-xl border ${errors.name ? 'border-red-500' : 'border-[var(--color-light-gray)]'} focus:outline-none focus:ring-2 focus:ring-[var(--color-light-blue)]`}
                            placeholder="John Doe"
                        />
                        {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
                    </div>

                    {role === 'recruiter' && (
                        <div className="space-y-6 rounded-xl border border-gray-100 bg-[var(--color-bg-base)] p-4">
                            <div>
                                <label className="block text-sm font-medium text-[var(--color-navy)] mb-1">Company Name</label>
                                <input {...register('companyName')} className="w-full px-4 py-3 rounded-xl border border-[var(--color-light-gray)] focus:outline-none focus:ring-2 focus:ring-[var(--color-light-blue)]" placeholder="ExpertPLM Technologies" />
                                <p className="mt-1 text-xs text-[var(--color-text-gray)]">Company name is required for recruiter accounts.</p>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-sm font-medium text-[var(--color-navy)] mb-1">Company Phone</label>
                                        <input {...register('companyPhone')} required={recruiterRequired} className="w-full px-4 py-3 rounded-xl border border-[var(--color-light-gray)] focus:outline-none focus:ring-2 focus:ring-[var(--color-light-blue)]" placeholder="+91..." />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[var(--color-navy)] mb-1">Company Size</label>
                                        <select {...register('companySize')} required={recruiterRequired} className="w-full px-4 py-3 rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-white)] focus:outline-none focus:ring-2 focus:ring-[var(--color-light-blue)]">
                                        <option value="">Select size</option>
                                        <option value="Startup (0–10)">Startup (0-10)</option>
                                        <option value="Small (11–50)">Small (11-50)</option>
                                        <option value="Medium (51–200)">Medium (51-200)</option>
                                        <option value="Large (201–1000)">Large (201-1000)</option>
                                        <option value="Enterprise (1000+)">Enterprise (1000+)</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[var(--color-navy)] mb-1">Company Website</label>
                                <input {...register('companyWebsite')} className="w-full px-4 py-3 rounded-xl border border-[var(--color-light-gray)] focus:outline-none focus:ring-2 focus:ring-[var(--color-light-blue)]" placeholder="https://example.com" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[var(--color-navy)] mb-1">Company Description</label>
                                <textarea {...register('companyDescription')} rows={3} className="w-full px-4 py-3 rounded-xl border border-[var(--color-light-gray)] focus:outline-none focus:ring-2 focus:ring-[var(--color-light-blue)]" placeholder="Tell candidates what your company does." />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[var(--color-navy)] mb-1">Company Logo (PNG/JPEG, required)</label>
                                <input
                                    id="companyLogoUpload"
                                    type="file"
                                    accept="image/*"
                                    className="sr-only"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0] || null;
                                        setLogoFile(file);
                                        setLogoPreview(file ? URL.createObjectURL(file) : '');
                                    }}
                                />
                                <label htmlFor="companyLogoUpload" className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-[var(--color-light-gray)] bg-[var(--color-white)] px-4 py-3 text-sm text-[var(--color-text-gray)] transition hover:border-[var(--color-primary)] hover:bg-blue-50">
                                    <span>{logoFile ? logoFile.name : 'Upload company logo (PNG/JPG)'} </span>
                                    <span className="rounded-full bg-[var(--color-bg-base)] px-3 py-1 text-xs font-semibold text-[var(--color-primary)]">Browse</span>
                                </label>
                                {logoPreview && (
                                    <div className="mt-3 flex items-center gap-3 rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-bg-base)] p-3">
                                        <img src={logoPreview} alt="Company logo preview" className="h-14 w-14 rounded-lg object-cover border border-[var(--color-light-gray)] bg-white" />
                                        <div>
                                            <p className="text-sm font-semibold text-[var(--color-navy)]">Logo preview</p>
                                            <p className="text-xs text-[var(--color-text-gray)]">This image will appear on your jobs and recruiter card.</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-[var(--color-navy)] mb-1">Email</label>
                        <input
                            {...register('email')}
                            type="email"
                            className={`w-full px-4 py-3 rounded-xl border ${errors.email ? 'border-red-500' : 'border-[var(--color-light-gray)]'} focus:outline-none focus:ring-2 focus:ring-[var(--color-light-blue)]`}
                            placeholder="you@example.com"
                        />
                        {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-[var(--color-navy)] mb-1">Password</label>
                        <input
                            {...register('password')}
                            type="password"
                            className={`w-full px-4 py-3 rounded-xl border ${errors.password ? 'border-red-500' : 'border-[var(--color-light-gray)]'} focus:outline-none focus:ring-2 focus:ring-[var(--color-light-blue)]`}
                            placeholder="••••••••"
                        />
                        {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className={`w-full text-white py-3 rounded-xl font-bold transition flex justify-center items-center gap-2 ${
                            selectedRole === 'seeker' ? 'bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)]' : 'bg-[var(--color-accent)] hover:bg-teal-600'
                        } disabled:opacity-70 disabled:cursor-not-allowed`}
                    >
                        {isLoading ? <Loader2 size={20} className="animate-spin" /> : 'Create Account'}
                    </button>
                    
                    <p className="text-center text-sm text-[var(--color-text-gray)] mt-6">
                        Already have an account? <Link to="/login" className="text-[var(--color-primary)] font-medium hover:underline">Log in</Link>
                    </p>
                </form>
            </div>
        </div>
    );
};

export default Register;
