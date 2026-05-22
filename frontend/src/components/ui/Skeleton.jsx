const Skeleton = ({ className = 'h-4 w-full rounded-md' }) => {
    return <div className={`skeleton ${className}`} aria-hidden="true" />;
};

export default Skeleton;
