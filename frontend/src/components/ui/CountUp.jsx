import { useEffect, useRef, useState } from 'react';

// Lightweight CountUp replacement (no external dependency)
const CountUp = ({ end = 0, duration = 1.2, separator = ',', decimals = 0 }) => {
    const [value, setValue] = useState(0);
    const rafRef = useRef(null);
    const startRef = useRef(null);

    useEffect(() => {
        let start = null;
        const from = 0;
        const to = Number(end) || 0;
        const total = Math.max(1, duration * 1000);

        const step = (timestamp) => {
            if (!start) start = timestamp;
            const progress = Math.min((timestamp - start) / total, 1);
            const current = from + (to - from) * progress;
            setValue(Number(current.toFixed(decimals)));
            if (progress < 1) {
                rafRef.current = requestAnimationFrame(step);
            }
        };

        rafRef.current = requestAnimationFrame(step);

        return () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
        };
    }, [end, duration, decimals]);

    const format = (n) => {
        if (typeof n !== 'number') return n;
        const parts = n.toFixed(decimals).split('.');
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, separator);
        return parts.join('.');
    };

    return <>{format(value)}</>;
};

export default CountUp;
