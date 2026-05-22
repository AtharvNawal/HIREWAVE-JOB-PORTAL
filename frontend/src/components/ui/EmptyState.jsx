import { Link } from 'react-router-dom';

const EmptyState = ({ title = 'Nothing here', description = '', ctaText = 'Explore jobs', ctaTo = '/jobs' }) => {
    return (
        <div className="rounded-xl border border-dashed border-[var(--color-light-gray)] bg-transparent p-8 text-center">
            <div className="mx-auto mb-4 h-24 w-24 rounded-full bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-dark)]/20 flex items-center justify-center text-white text-2xl font-bold">HW</div>
            <h3 className="text-lg font-bold text-[var(--color-navy)]">{title}</h3>
            {description && <p className="mt-2 text-sm text-[var(--color-text-gray)]">{description}</p>}
            <div className="mt-4">
                <Link to={ctaTo} className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-white">{ctaText}</Link>
            </div>
        </div>
    );
};

export default EmptyState;
