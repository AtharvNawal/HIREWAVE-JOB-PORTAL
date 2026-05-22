import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email({ message: 'Valid email is required' }),
  password: z.string().min(1, { message: 'Password is required' }),
  role: z.enum(['seeker', 'recruiter'], { message: 'Role is required' }),
});

export const registerSchema = z.object({
  email: z.string().email({ message: 'Valid email is required' }),
  password: z.string().min(8, { message: 'Password must be at least 8 characters' }),
  role: z.enum(['seeker', 'recruiter'], { message: 'Role is required' }),
});