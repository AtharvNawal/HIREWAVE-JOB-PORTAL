import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';

const ProtectedRoute = ({ roles }) => {
    const { user, isAuthenticated } = useAuthStore();
    const location = useLocation();

    if (!isAuthenticated) {
        return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    }

    if (roles?.length && !roles.includes(user?.role)) {
        return <Navigate to={user?.role === 'recruiter' ? '/dashboard/recruiter' : '/jobs'} replace />;
    }

    if (user?.role === 'seeker' && !user?.isProfileComplete && location.pathname !== '/complete-profile') {
        return <Navigate to="/complete-profile" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
