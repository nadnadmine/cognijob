import { BrowserRouter, Routes, Route, Link } from "react-router-dom";

// Page Publik & Auth
import LandingPage from "./pages/LandingPage";
import RegisterSelection from "./pages/RegisterSelection";
import Register from "./pages/Register";
import Login from "./pages/Login";
import ResetPassword from "./pages/ResetPassword";
import ProtectedRoute from "./components/ProtectedRoute";
import PublicLayout from "./components/layout/PublicLayout";

// Layout & Page Recruiter
import RecruiterLayout from "./components/layout/RecruiterLayout";
import DashboardOverview from "./pages/recruiter/DashboardOverview";
import JobDetail from "./pages/recruiter/JobDetail";
import Settings from "./pages/recruiter/Settings";
import CreateJob from "./pages/recruiter/CreateJob";
import Jobs from "./pages/recruiter/Jobs";
import EditJob from "./pages/recruiter/EditJob";
import Messages from "./pages/recruiter/Messages";
import ApplicantManagement from "./pages/recruiter/ApplicantManagement";
import ApplicantList from "./pages/recruiter/ApplicantList";
import ApplicantDetail from "./pages/recruiter/ApplicantDetail";
import CompanyProfile from "./pages/recruiter/CompanyProfile";

// Layout & Page Job Seeker
import JobseekerLayout from "./components/layout/JobseekerLayout";
import DashboardJobseeker from "./pages/JobSeeker/DashboardJobseeker";
import ProfileLogic from "./pages/JobSeeker/ProfileLogic";
import EditProfileLogic from "./pages/JobSeeker/EditProfileLogic";
import Notif from "./pages/JobSeeker/Notif";
import MessagesJob from "./pages/JobSeeker/MessagesJob";
import Companies from "./pages/JobSeeker/Companies";
import ApplicantStatus from "./pages/JobSeeker/ApplicantStatus";
import DetailJobListing from "./pages/JobSeeker/DetailJobListing";
import LamarJob from "./pages/JobSeeker/LamarJob";
import SettingsJobSeeker from "./pages/JobSeeker/SettingsJobSeeker";

function NotFoundPage() {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 text-center"
      style={{
        background: "linear-gradient(180deg, #E6CDEE 25.96%, #D6CDEE 50.48%, #CDD6EE 77.88%)",
      }}
    >
      <div className="bg-[#EBECF0] border border-black/30 rounded-[24px] p-10 max-w-md w-full shadow-lg">
        <h1 className="text-5xl font-bold text-[#0B173D] mb-2">404</h1>
        <p className="text-lg font-bold text-[#1E42AC] mb-2">Halaman Tidak Ditemukan</p>
        <p className="text-sm text-gray-600 mb-6">
          Maaf, halaman yang kamu cari tidak tersedia atau telah dipindahkan.
        </p>
        <Link
          to="/"
          className="inline-block px-6 py-2.5 bg-[#0B173D] text-white rounded-full text-sm font-semibold hover:bg-[#1E42AC] transition-colors"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ================= RUTE PUBLIK & AUTH ================= */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/register" element={<RegisterSelection />} />
        <Route path="/register/:role" element={<Register />} />

        {/* Browse Publik (Tanpa Login) */}
        <Route element={<PublicLayout />}>
          <Route path="/jobs" element={<DashboardJobseeker isPublic />} />
          <Route path="/jobs/:id" element={<DetailJobListing isPublic />} />
          <Route path="/companies" element={<Companies isPublic />} />
          <Route path="/companies/:companyId" element={<Companies isPublic />} />
        </Route>

        {/* ================= RUTE DASHBOARD RECRUITER ================= */}
        <Route element={<ProtectedRoute allowedRoles={["recruiter"]} />}>
          <Route path="/recruiter" element={<RecruiterLayout />}>
            <Route path="dashboard" element={<DashboardOverview />} />
            <Route path="jobs" element={<Jobs />} />
            <Route path="jobs/job/:id" element={<JobDetail />} />
            <Route path="create-job" element={<CreateJob />} />
            <Route path="edit-job/:id" element={<EditJob />} />
            <Route path="applicants" element={<ApplicantManagement />} />
            <Route path="applicants/list/:jobId" element={<ApplicantList />} />
            <Route path="applicant/detail/:id" element={<ApplicantDetail />} />
            <Route path="messages" element={<Messages />} />
            <Route path="company-profile" element={<CompanyProfile />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Route>

        {/* ================= RUTE DASHBOARD JOB SEEKER ================= */}
        <Route element={<ProtectedRoute allowedRoles={["job_seeker", "jobseeker"]} />}>
          <Route path="/jobseeker" element={<JobseekerLayout />}>
            <Route path="joblisting" element={<DashboardJobseeker />} />
            <Route path="joblisting/:id" element={<DetailJobListing />} />
            <Route path="joblisting/:id/lamar" element={<LamarJob />} />
            <Route path="companies" element={<Companies />} />
            <Route path="companies/:companyId" element={<Companies />} />
            <Route path="messages" element={<MessagesJob />} />
            <Route path="applicant-status" element={<ApplicantStatus />} />
            <Route path="notifications" element={<Notif />} />
            <Route path="profile" element={<ProfileLogic />} />
            <Route path="editprofile" element={<EditProfileLogic />} />
            <Route path="settings" element={<SettingsJobSeeker />} />
          </Route>
        </Route>

        {/* Fallback 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
