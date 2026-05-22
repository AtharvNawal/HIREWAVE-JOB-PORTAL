import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../../api/axios';
import { ArrowLeft, Download, Loader2, FileText } from 'lucide-react';

const ResumeViewer = () => {
    const { applicationId } = useParams();

    const { data, isLoading, error } = useQuery({
        queryKey: ['resume-viewer', applicationId],
        queryFn: async () => {
            const res = await api.get(`/applications/${applicationId}/resume`, { responseType: 'blob' });
            return {
                blob: res.data,
                mimeType: res.headers['content-type'] || 'application/octet-stream',
                fileName: (res.headers['content-disposition'] || '').match(/filename="?([^";]+)"?/i)?.[1] || 'resume'
            };
        }
    });

    const [previewUrl, setPreviewUrl] = useState('');

    useEffect(() => {
        if (!data) return undefined;

        const objectUrl = URL.createObjectURL(data.blob);
        setPreviewUrl(objectUrl);

        return () => URL.revokeObjectURL(objectUrl);
    }, [data]);

    if (isLoading) {
        return <div className="flex justify-center p-12 text-[var(--color-primary)]"><Loader2 className="animate-spin" size={32} /></div>;
    }

    if (error) {
        const apiBase = (api.defaults && api.defaults.baseURL) ? api.defaults.baseURL.replace(/\/$/, '') : (import.meta.env.VITE_API_URL || 'http://localhost:5001/api');
        const directUrl = `${apiBase}/applications/${applicationId}/resume`;
        const status = error.response?.status;
        const message = error.response?.data?.message || error.message;

        return (
            <div className="rounded-xl bg-red-50 p-8 text-center text-red-600">
                <p className="font-semibold">Unable to load the resume viewer.</p>
                <p className="mt-2 text-sm">{status ? `Server responded with ${status}` : 'Request failed'}</p>
                <p className="mt-1 text-sm">{message}</p>
                <div className="mt-4 flex items-center justify-center gap-3">
                    <a href={directUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 font-semibold text-white transition hover:bg-[var(--color-primary-dark)]">
                        Open Directly
                    </a>
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-6xl space-y-6">
            <Link to="/dashboard/recruiter" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-primary)] hover:underline">
                <ArrowLeft size={16} /> Back to Dashboard
            </Link>

            <div className="rounded-2xl border border-[var(--color-light-gray)] bg-[var(--color-white)] p-5 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-wide text-[var(--color-text-gray)]">Resume Viewer</p>
                        <h1 className="mt-1 text-2xl font-bold text-[var(--color-navy)]">{data.fileName}</h1>
                    </div>
                    <a href={previewUrl} download={data.fileName} className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 font-semibold text-white transition hover:bg-[var(--color-primary-dark)]">
                        <Download size={16} /> Download
                    </a>
                </div>

                <div className="mt-5 overflow-hidden rounded-xl border border-[var(--color-light-gray)] bg-[var(--color-bg-base)]">
                    {data.mimeType.includes('pdf') ? (
                        <iframe title="Resume preview" src={previewUrl} className="h-[78vh] w-full" />
                    ) : (
                        <div className="flex h-[78vh] flex-col items-center justify-center gap-3 p-6 text-center">
                            <FileText size={40} className="text-[var(--color-primary)]" />
                            <p className="text-lg font-semibold text-[var(--color-navy)]">Preview is available inside HireWave.</p>
                            <p className="max-w-lg text-sm text-[var(--color-text-gray)]">This file type is saved in your app and can be downloaded from here. For the best inline preview, PDF resumes render directly in the browser.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ResumeViewer;