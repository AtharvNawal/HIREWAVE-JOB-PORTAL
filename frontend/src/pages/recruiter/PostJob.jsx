import { useState } from 'react';
import { useEffect } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

const PostJob = () => {
    const { jobId } = useParams();
    const isEditMode = Boolean(jobId);
    const extractAmount = (value) => {
        const match = String(value || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
        return match ? Number(match[1]) : '';
    };
    const { register, handleSubmit, reset, control } = useForm({
        defaultValues: {
            numberOfOpenings: 1,
            jobType: 'Full-Time',
            compensationPeriod: 'Yearly',
            workflowRounds: [{ stepName: '', description: '', assignedTo: '' }]
        }
    });
    const { fields, append, remove } = useFieldArray({
        control,
        name: 'workflowRounds'
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoading, setIsLoading] = useState(isEditMode);
    const navigate = useNavigate();

    useEffect(() => {
        if (!isEditMode) return;

        const loadJob = async () => {
            try {
                const res = await api.get(`/jobs/${jobId}`);
                const job = res.data.data.job;
                const workflowSteps = Array.isArray(job.hiringWorkflow) && job.hiringWorkflow.length > 0
                    ? job.hiringWorkflow
                    : [{ stepName: '', description: '', assignedTo: '' }];
                reset({
                    title: job.title || '',
                    description: job.description || '',
                    requirements: job.requirements || '',
                    skills: Array.isArray(job.skills) ? job.skills.join(', ') : '',
                    jobType: job.jobType || 'Full-Time',
                    location: job.location || '',
                    compensationAmount: job.compensationAmount || extractAmount(job.salary) || '',
                    compensationPeriod: job.compensationPeriod || 'Yearly',
                    experienceRequired: job.experienceRequired || '',
                    numberOfOpenings: job.numberOfOpenings || 1,
                    applicationDeadline: job.applicationDeadline ? new Date(job.applicationDeadline).toISOString().slice(0, 10) : '',
                    workflowRounds: workflowSteps.map((step) => ({
                        stepName: step.stepName || '',
                        description: step.description || '',
                        assignedTo: step.assignedTo || ''
                    }))
                });
            } catch (error) {
                toast.error(error.response?.data?.message || 'Failed to load job for editing.');
                navigate('/dashboard/recruiter');
            } finally {
                setIsLoading(false);
            }
        };

        loadJob();
    }, [isEditMode, jobId, navigate, reset]);

    const onSubmit = async (data) => {
        // Convert comma separated string to array for skills
        if (typeof data.skills === 'string') {
            data.skills = data.skills.split(',').map(s => s.trim()).filter(s => s !== '');
        } else {
            data.skills = [];
        }
        data.compensationAmount = Number(data.compensationAmount) || undefined;
        data.compensationPeriod = data.compensationPeriod || 'Yearly';
        data.hiringWorkflow = (data.workflowRounds || [])
            .map((round, index) => ({
                stepName: round.stepName?.trim() || `Round ${index + 1}`,
                description: round.description?.trim() || '',
                assignedTo: round.assignedTo?.trim() || ''
            }))
            .filter((round) => round.stepName || round.description || round.assignedTo);
        delete data.workflowRounds;

        setIsSubmitting(true);
        try {
            if (isEditMode) {
                await api.put(`/jobs/${jobId}`, data);
                toast.success('Job updated successfully!');
            } else {
                await api.post('/jobs', data);
                toast.success('Job posted successfully!');
            }
            navigate('/dashboard/recruiter');
        } catch (error) {
            toast.error(error.response?.data?.message || (isEditMode ? 'Failed to update job' : 'Failed to post job'));
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoading) {
        return <div className="flex justify-center p-12 text-[var(--color-primary)]"><Loader2 className="animate-spin" size={28} /></div>;
    }

    return (
        <div className="max-w-3xl mx-auto bg-[var(--color-white)] p-8 border border-[var(--color-light-gray)] rounded-xl shadow-sm">
            <div className="mb-8 border-b pb-6">
                <h1 className="text-2xl font-bold text-[var(--color-navy)]">{isEditMode ? 'Edit Job Posting' : 'Post a New Job'}</h1>
                <p className="text-[var(--color-text-gray)] mt-2">{isEditMode ? 'Update the details of this opening.' : 'Fill in the details to publish your job listing.'}</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div>
                    <label className="block text-sm font-medium mb-1">Job Title / Role</label>
                    <input {...register('title', { required: true })} className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[var(--color-light-blue)] outline-none" placeholder="e.g. Senior Frontend Developer" />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">Job Description</label>
                    <textarea {...register('description', { required: true })} rows={4} className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[var(--color-light-blue)] outline-none" placeholder="Details about the role..." />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">Requirements</label>
                    <textarea {...register('requirements', { required: true })} rows={3} className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[var(--color-light-blue)] outline-none" placeholder="What you expect from the candidate..." />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">Required Skills (Comma separated)</label>
                    <input {...register('skills', { required: true })} placeholder="React, Node.js, Design Systems..." className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[var(--color-light-blue)] outline-none" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium mb-1">Job Type</label>
                        <select {...register('jobType')} className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[var(--color-light-blue)] outline-none bg-[var(--color-white)]">
                            <option value="Full-Time">Full-Time</option>
                            <option value="Part-Time">Part-Time</option>
                            <option value="Internship">Internship</option>
                            <option value="Apprenticeship">Apprenticeship</option>
                            <option value="Remote">Remote</option>
                            <option value="Hybrid">Hybrid</option>
                            <option value="On-site">On-site</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Job Location</label>
                        <input {...register('location')} placeholder="Pune, Remote, Hybrid..." className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[var(--color-light-blue)] outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Salary / Stipend Amount</label>
                        <input type="number" min="0" {...register('compensationAmount')} placeholder="e.g. 55000" className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[var(--color-light-blue)] outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Compensation Period</label>
                        <select {...register('compensationPeriod')} className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[var(--color-light-blue)] outline-none bg-[var(--color-white)]">
                            <option value="Monthly">Monthly</option>
                            <option value="Yearly">Yearly</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Experience Required</label>
                        <input {...register('experienceRequired')} placeholder="e.g. 2-4 Years" className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[var(--color-light-blue)] outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Number of Openings</label>
                        <input type="number" {...register('numberOfOpenings')} className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[var(--color-light-blue)] outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Application Deadline</label>
                        <input type="date" {...register('applicationDeadline')} className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[var(--color-light-blue)] outline-none" />
                    </div>
                    <div className="md:col-span-2 space-y-4">
                        <div className="flex items-center justify-between gap-3">
                            <label className="block text-sm font-medium mb-1">Hiring Workflow Rounds</label>
                            <button
                                type="button"
                                onClick={() => append({ stepName: '', description: '', assignedTo: '' })}
                                className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-primary)] px-3 py-2 text-sm font-semibold text-[var(--color-primary)] hover:bg-blue-50"
                            >
                                <Plus size={16} /> Add another round
                            </button>
                        </div>

                        <div className="space-y-4">
                            {fields.map((field, index) => (
                                <div key={field.id} className="rounded-2xl border border-[var(--color-light-gray)] bg-[var(--color-bg-base)] p-4">
                                    <div className="mb-3 flex items-center justify-between gap-3">
                                        <p className="text-sm font-bold text-[var(--color-navy)]">Round {index + 1}</p>
                                        {fields.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => remove(index)}
                                                className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                                            >
                                                <Trash2 size={16} /> Remove
                                            </button>
                                        )}
                                    </div>

                                    <div className="grid gap-4 md:grid-cols-2">
                                        <div>
                                            <label className="block text-sm font-medium mb-1">Round Name</label>
                                            <input
                                                {...register(`workflowRounds.${index}.stepName`)}
                                                placeholder={`Round ${index + 1} name`}
                                                className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:ring-2 focus:ring-[var(--color-light-blue)]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium mb-1">Delegate To / Owner</label>
                                            <input
                                                {...register(`workflowRounds.${index}.assignedTo`)}
                                                placeholder="Recruiter, panel, hiring manager"
                                                className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:ring-2 focus:ring-[var(--color-light-blue)]"
                                            />
                                        </div>
                                        <div className="md:col-span-2">
                                            <label className="block text-sm font-medium mb-1">Round Details</label>
                                            <textarea
                                                {...register(`workflowRounds.${index}.description`)}
                                                rows={3}
                                                placeholder={index === 0 ? 'OA' : 'Technical interview'}
                                                className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:ring-2 focus:ring-[var(--color-light-blue)]"
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="pt-6 border-t border-[var(--color-light-gray)]">
                    <button type="submit" disabled={isSubmitting} className="w-full bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-medium py-3 rounded-lg transition flex justify-center items-center gap-2">
                        {isSubmitting ? <Loader2 className="animate-spin" /> : (isEditMode ? 'Save Changes' : 'Publish Job Post')}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default PostJob;
