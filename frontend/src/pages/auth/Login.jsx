import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema } from '../../validations/auth.schema';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { Loader2 } from 'lucide-react';

const Login = () => {
    const navigate = useNavigate();
    const login = useAuthStore((state) => state.login);
    const [isLoading, setIsLoading] = useState(false);

    const { register, handleSubmit, formState: { errors }, watch } = useForm({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            role: 'seeker'
        }
    });

    const activeRole = watch('role');

    const onSubmit = async (data) => {
        setIsLoading(true);
        try {
            const res = await api.post('/auth/login', data);
            login(res.data.data.user, res.data.token);
            toast.success('Logged in successfully!');
            
            // Redirect based on role & profile completion
            if (data.role === 'seeker') {
                if (!res.data.data.user.isProfileComplete) {
                    navigate('/complete-profile');
                } else {
                    navigate('/jobs');
                }
            } else {
                navigate('/dashboard/recruiter');
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to login. Please check credentials.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="max-w-md mx-auto mt-16 bg-[var(--color-white)] p-8 border border-[var(--color-light-gray)] rounded-xl shadow-sm">
            <div className="text-center mb-8">
                <h1 className="text-2xl font-bold text-[var(--color-navy)]">Welcome back to HireWave</h1>
                <p className="text-[var(--color-text-gray)] mt-2">Log in to your account</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                {/* Role Switcher */}
                <div className="flex bg-[var(--color-bg-base)] p-1 rounded-lg">
                    <label className={`flex-1 text-center py-2 rounded-md cursor-pointer transition ${activeRole === 'seeker' ? 'bg-[var(--color-white)] shadow-sm font-medium text-[var(--color-primary)]' : 'text-[var(--color-text-gray)]'}`}>
                        <input type="radio" value="seeker" {...register('role')} className="hidden" />
                        Job Seeker
                    </label>
                    <label className={`flex-1 text-center py-2 rounded-md cursor-pointer transition ${activeRole === 'recruiter' ? 'bg-[var(--color-white)] shadow-sm font-medium text-[var(--color-primary)]' : 'text-[var(--color-text-gray)]'}`}>
                        <input type="radio" value="recruiter" {...register('role')} className="hidden" />
                        Recruiter
                    </label>
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">Email Address</label>
                    <input 
                        type="email"
                        {...register('email')}
                        className={`w-full p-3 rounded-lg border ${errors.email ? 'border-red-500' : 'border-gray-300'} focus:ring-2 focus:ring-[var(--color-light-blue)] outline-none transition`} 
                    />
                    {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">Password</label>
                    <input 
                        type="password"
                        {...register('password')}
                        className={`w-full p-3 rounded-lg border ${errors.password ? 'border-red-500' : 'border-gray-300'} focus:ring-2 focus:ring-[var(--color-light-blue)] outline-none transition`} 
                    />
                    {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
                </div>

                <button 
                    type="submit" 
                    disabled={isLoading}
                    className="w-full bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-medium py-3 rounded-lg transition flex items-center justify-center gap-2"
                >
                    {isLoading ? <Loader2 className="animate-spin" size={20} /> : 'Log In'}
                </button>
            </form>

            <p className="text-center mt-6 text-sm text-[var(--color-text-gray)]">
                Don't have an account? <Link to="/register" className="text-[var(--color-primary)] font-medium hover:underline">Sign up</Link>
            </p>
        </div>
    );
};

export default Login;