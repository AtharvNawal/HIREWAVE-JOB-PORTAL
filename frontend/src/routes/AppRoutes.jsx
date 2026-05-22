import { Routes, Route } from 'react-router-dom';
import RootLayout from '../layouts/RootLayout';
import ProtectedRoute from './ProtectedRoute';
import Home from '../pages/Home';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import CompleteProfile from '../pages/seeker/CompleteProfile';
import RecruiterProfile from '../pages/recruiter/RecruiterProfile';
import JobBrowser from '../pages/seeker/JobBrowser';
import MyApplications from '../pages/seeker/MyApplications';
import SeekerDashboard from '../pages/seeker/Dashboard';
import JobDetails from '../pages/seeker/JobDetails';
import Dashboard from '../pages/recruiter/Dashboard';
import PostJob from '../pages/recruiter/PostJob';
import ApplicantBoard from '../pages/recruiter/ApplicantBoard';
import ResumeViewer from '../pages/recruiter/ResumeViewer';
import Contact from '../pages/Contact';

const NotFound = () => <div className="text-center p-12 h-96 flex items-center justify-center"><h1 className="text-2xl font-bold">404 - Page Not Found</h1></div>;

const AppRoutes = () => {
    return (
        <Routes>
            <Route path="/" element={<RootLayout />}>
                <Route index element={<Home />} />
                <Route path="login" element={<Login />} />
                <Route path="register" element={<Register />} />
                <Route path="contact" element={<Contact />} />
                <Route element={<ProtectedRoute />}>
                    <Route path="jobs" element={<JobBrowser />} />
                    <Route path="jobs/:jobId" element={<JobDetails />} />
                </Route>

                <Route element={<ProtectedRoute roles={['seeker']} />}>
                    <Route path="complete-profile" element={<CompleteProfile />} />
                    <Route path="dashboard/seeker" element={<SeekerDashboard />} />
                    <Route path="applications" element={<MyApplications />} />
                </Route>

                <Route element={<ProtectedRoute roles={['recruiter']} />}>
                    <Route path="dashboard/recruiter" element={<Dashboard />} />
                    <Route path="recruiter/profile" element={<RecruiterProfile />} />
                    <Route path="jobs/post" element={<PostJob />} />
                    <Route path="jobs/:jobId/edit" element={<PostJob />} />
                    <Route path="jobs/:jobId/applicants" element={<ApplicantBoard />} />
                    <Route path="recruiter/resumes/:applicationId" element={<ResumeViewer />} />
                    <Route path="resumes/:applicationId" element={<ResumeViewer />} />
                </Route>
                
                <Route path="*" element={<NotFound />} />
            </Route>
        </Routes>
    );
};

export default AppRoutes;
