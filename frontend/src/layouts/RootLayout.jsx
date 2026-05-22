import { Outlet, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Bell, Briefcase, Contact2, LogOut, Menu, UserCircle, X } from 'lucide-react';
import { useSocket } from '../hooks/useSocket';
import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';

const RootLayout = () => {
    const { user, isAuthenticated, logout } = useAuthStore();
    const navigate = useNavigate();
    const location = useLocation();
    const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

    const socket = useSocket();
    const [notifications, setNotifications] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [navProfile, setNavProfile] = useState({ image: '', displayName: '', kind: 'seeker' });
    // Dark mode removed: always use light theme

    useEffect(() => {
        let mounted = true;
        const load = async () => {
            if (!user) return;
            try {
                const res = await api.get('/notifications?limit=10');
                if (mounted) setNotifications(res.data.data.notifications || []);
            } catch {
                // ignore
            }
        };
        load();
        return () => { mounted = false; };
    }, [user]);

    useEffect(() => {
        if (!socket) return;
        const handler = (payload) => {
            setNotifications((prev) => [payload, ...prev].slice(0, 20));
        };
        socket.on('notification:new', handler);
        return () => socket.off('notification:new', handler);
    }, [socket]);

    useEffect(() => {
        let mounted = true;

        const loadProfile = async () => {
            if (!user?.role) {
                if (mounted) setNavProfile({ image: '', displayName: '', kind: 'seeker' });
                return;
            }

            try {
                const endpoint = user.role === 'recruiter' ? '/recruiter/profile' : '/seeker/profile';
                const res = await api.get(endpoint);
                const profile = res.data?.data?.profile;
                const image = user.role === 'recruiter'
                    ? profile?.companyLogoAsset?.dataUrl || profile?.companyLogo || ''
                    : profile?.profilePictureAsset?.dataUrl || profile?.profilePicture || '';

                if (mounted) {
                    setNavProfile({
                        image,
                        displayName: user.role === 'recruiter'
                            ? profile?.companyName || profile?.hrName || user?.name || user?.email || ''
                            : profile?.fullName || user?.name || user?.email || '',
                        kind: user.role
                    });
                }
            } catch {
                if (mounted) {
                    setNavProfile({
                        image: '',
                        displayName: user?.name || user?.email || '',
                        kind: user?.role || 'seeker'
                    });
                }
            }
        };

        loadProfile();
        return () => {
            mounted = false;
        };
    }, [location.pathname, user?.role, user?.name, user?.email]);

    const unreadCount = notifications.filter(n => !n.isRead).length;

    const markAllRead = async () => {
        try {
            await api.patch('/notifications/read-all');
            setNotifications([]);
        } catch {
            // ignore
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    const navLinkClass = ({ isActive }) => (
        `rounded-full px-3 py-2 transition ${isActive ? 'bg-blue-50 text-[var(--color-primary)]' : 'text-[var(--color-text-gray)] hover:text-[var(--color-primary)]'}`
    );

    const isAboutActive = location.pathname === '/' && location.hash === '#about';
    const aboutLinkClass = `rounded-full px-3 py-2 transition ${isAboutActive ? 'bg-blue-50 text-[var(--color-primary)]' : 'text-[var(--color-text-gray)] hover:text-[var(--color-primary)]'}`;

    const profileAvatar = navProfile.image ? (
        <img
            src={navProfile.image}
            alt={navProfile.displayName || 'Profile'}
            className={`h-8 w-8 shrink-0 object-cover ${navProfile.kind === 'recruiter' ? 'rounded-xl' : 'rounded-full'}`}
        />
    ) : (
        <UserCircle size={18} />
    );

    return (
        <div className="min-h-screen flex flex-col bg-[var(--color-bg-base)]">
            {/* Global Toaster for Notifications */}
            <Toaster position="top-right" />

            {/* Simple Universal Navbar */}
            <header className="w-full bg-[var(--color-white)]/90 backdrop-blur-sm shadow-sm border-b border-[var(--color-light-gray)] sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between mobile-header-padding">
                    <Link to="/" className="flex items-center gap-2 text-[var(--color-primary)]">
                        <Briefcase size={28} />
                        <span className="font-bold text-xl tracking-tight">HireWave</span>
                    </Link>

                    {isAuthPage ? null : (
                        <nav className="hidden md:flex gap-6 text-sm font-medium text-[var(--color-text-gray)]">
                            {user?.role !== 'recruiter' && <NavLink to="/jobs" className={navLinkClass}>Find Jobs</NavLink>}
                            <Link to="/#about" className={aboutLinkClass}>About</Link>
                            {isAuthenticated && user?.role === 'seeker' && <NavLink to="/applications" className={navLinkClass}>Applications</NavLink>}
                            {isAuthenticated && user?.role === 'recruiter' && <NavLink to="/dashboard/recruiter" className={navLinkClass}>Dashboard</NavLink>}
                        </nav>
                    )}

                    <div className="flex items-center gap-3">
                        {/* Theme removed - always light */}
                        {isAuthPage ? null : isAuthenticated ? (
                            <>
                                <div className="relative">
                                    <button onClick={() => setShowNotifications((s) => !s)} className="rounded-lg border border-[var(--color-light-gray)] p-2 text-[var(--color-text-gray)] inline-flex touch-target" aria-label="Notifications">
                                        <Bell size={18} />
                                        {unreadCount > 0 && <span className="absolute -top-1 -right-1 inline-flex items-center justify-center rounded-full bg-red-500 text-white text-xs w-5 h-5">{unreadCount}</span>}
                                    </button>

                                    {showNotifications && (
                                        <div className="absolute right-0 mt-2 w-80 rounded-lg border bg-[var(--color-white)] shadow-lg z-50">
                                            <div className="flex items-center justify-between border-b px-3 py-2">
                                                <strong>Notifications</strong>
                                                <div className="flex items-center gap-2">
                                                    <button onClick={markAllRead} className="text-sm text-[var(--color-primary)]">Mark all read</button>
                                                    <button onClick={() => setShowNotifications(false)} className="p-1 text-gray-500"><X size={14} /></button>
                                                </div>
                                            </div>
                                            <div className="max-h-64 overflow-auto">
                                                {notifications.length === 0 && <div className="p-4 text-sm text-[var(--color-text-gray)]">No notifications</div>}
                                                {notifications.map((n) => (
                                                    <div key={n._id} onClick={async () => {
                                                        try {
                                                            await api.patch(`/notifications/${n._id}/read`);
                                                            setNotifications((prev) => prev.filter((p) => p._id !== n._id));
                                                        } catch {
                                                            // ignore
                                                        }
                                                    }} className={`cursor-pointer px-3 py-2 border-b hover:bg-gray-50 ${n.isRead ? '' : 'bg-blue-50'}`}>
                                                        <div className="text-sm font-semibold">{n.title}</div>
                                                        <div className="text-xs text-[var(--color-text-gray)]">{n.message}</div>
                                                        <div className="text-[10px] text-gray-400 mt-1">{new Date(n.createdAt).toLocaleString()}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <Link to={user?.role === 'recruiter' ? '/dashboard/recruiter' : '/dashboard/seeker'} className="hidden items-center gap-2 rounded-lg border border-[var(--color-light-gray)] px-3 py-2 text-sm font-medium text-[var(--color-navy)] md:flex">
                                    {profileAvatar}
                                    <span className="max-w-36 truncate">{navProfile.displayName || user?.name || user?.email}</span>
                                </Link>
                                <button onClick={handleLogout} className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-navy)] px-3 py-2 text-sm font-medium text-white touch-target">
                                    <LogOut size={16} /> Logout
                                </button>
                            </>
                        ) : isAuthPage ? null : (
                            <>
                                <Link to="/login" className="text-sm font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] my-auto transition">
                                    Log in
                                </Link>
                                <Link to="/register" className="text-sm font-medium bg-[var(--color-primary)] text-white px-4 py-2 rounded-md hover:bg-[var(--color-primary-dark)] transition">
                                    Sign up
                                </Link>
                            </>
                        )}
                        {!isAuthPage && (
                            <button onClick={() => setMobileOpen((s) => !s)} className="md:hidden text-[var(--color-text-gray)] touch-target" aria-label="Open menu">
                                {!mobileOpen ? <Menu size={22} /> : <X size={22} />}
                            </button>
                        )}
                    </div>
                </div>
            </header>

            {/* Mobile Nav Panel */}
            {mobileOpen && (
                <div className="fixed inset-0 z-40">
                    <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
                    <div className="absolute top-16 left-0 right-0 shadow-lg mobile-nav-panel p-4">
                        <nav className="flex flex-col gap-3">
                            {user?.role !== 'recruiter' && <NavLink to="/jobs" onClick={() => setMobileOpen(false)} className={navLinkClass}>Find Jobs</NavLink>}
                            <Link to="/#about" onClick={() => setMobileOpen(false)} className={aboutLinkClass}>About</Link>
                            {isAuthenticated && user?.role === 'seeker' && <NavLink to="/applications" onClick={() => setMobileOpen(false)} className={navLinkClass}>Applications</NavLink>}
                            {isAuthenticated && user?.role === 'recruiter' && <NavLink to="/dashboard/recruiter" onClick={() => setMobileOpen(false)} className={navLinkClass}>Dashboard</NavLink>}
                            <div className="border-t mt-2 pt-3 flex flex-col gap-2">
                                {isAuthenticated ? (
                                    <>
                                        <Link to={user?.role === 'recruiter' ? '/dashboard/recruiter' : '/dashboard/seeker'} onClick={() => setMobileOpen(false)} className="py-2 flex items-center gap-2">
                                            {profileAvatar}
                                            <span className="truncate">{navProfile.displayName || user?.name || user?.email}</span>
                                        </Link>
                                        <button onClick={() => { setMobileOpen(false); handleLogout(); }} className="py-2 text-left text-[var(--color-primary)]">Logout</button>
                                    </>
                                ) : (
                                    <>
                                        <Link to="/login" onClick={() => setMobileOpen(false)} className="py-2">Log in</Link>
                                        <Link to="/register" onClick={() => setMobileOpen(false)} className="py-2 bg-[var(--color-primary)] text-white px-3 py-2 rounded-md inline-block">Sign up</Link>
                                    </>
                                )}
                            </div>
                        </nav>
                    </div>
                </div>
            )}

            {/* Injected Page Content */}
            <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
                <div className="flex gap-6 w-full">
                    <div className="flex-1 w-full">
                        <Outlet />
                    </div>
                </div>
            </main>

            {/* Simple Universal Footer */}
            <footer className="mt-auto border-t border-[var(--color-light-gray)] bg-gradient-to-br from-[#07111f] via-[#0b1220] to-[#0f1b33] text-white">
                <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.2fr_0.8fr_0.8fr] lg:px-8">
                    <div>
                        <div className="flex items-center gap-2 text-white">
                            <Briefcase size={24} className="text-[var(--color-primary)]" />
                            <span className="text-xl font-bold tracking-tight">HireWave</span>
                        </div>
                        <p className="mt-3 max-w-md text-sm leading-6 text-slate-300">
                            A streamlined hiring platform for seekers and recruiters in the ExpertPLM ecosystem.
                        </p>
                    </div>
                    <div>
                        <h3 className="text-sm font-bold uppercase tracking-wide text-slate-200">Quick Links</h3>
                        <div className="mt-3 flex flex-col gap-2 text-sm text-slate-300">
                            {user?.role !== 'recruiter' && <Link to="/jobs" className="hover:text-white transition">Find Jobs</Link>}
                            <Link to="/#about" className={isAboutActive ? 'text-white font-semibold' : 'hover:text-white transition'}>About</Link>
                            <Link to="/contact" className="hover:text-white transition">Contact</Link>
                            {isAuthenticated && user?.role === 'recruiter' && <Link to="/dashboard/recruiter" className="hover:text-white transition">Recruiter Dashboard</Link>}
                            {isAuthenticated && user?.role === 'seeker' && <Link to="/dashboard/seeker" className="hover:text-white transition">Dashboard</Link>}
                        </div>
                    </div>
                    <div>
                        <h3 className="text-sm font-bold uppercase tracking-wide text-slate-200">Contact</h3>
                        <p className="mt-3 text-sm leading-6 text-slate-300">ExpertPLM Technologies<br />Placement and hiring support for PLM talent.</p>
                        <Link to="/contact" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-blue-300 hover:text-white transition"><Contact2 size={16} /> Open contact page</Link>
                    </div>
                </div>
                <div className="border-t border-white/10 py-4 text-center text-sm text-slate-400">
                    &copy; {new Date().getFullYear()} ExpertPLM Technologies - HireWave. All rights reserved.
                </div>
            </footer>
        </div>
    );
};

export default RootLayout;
