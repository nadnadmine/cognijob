import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Menu, X, LogOut, AlertTriangle } from "lucide-react";
import { removeToken } from "../../utils/storage";

import DashboardIcon from "../../assets/DashboardPages/DashboardIcon.png";
import JobIcon from "../../assets/DashboardPages/JobIcon.png";
import ApplicantIcon from "../../assets/DashboardPages/ApplicantIcon.png";
import EmailIcon from "../../assets/DashboardPages/EmailIcon.png";
import CompanyIcon from "../../assets/DashboardPages/CompanyIcon.png";
import SettingIcon from "../../assets/DashboardPages/SettingIcon.png";

export default function RecruiterLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const mainMenuItems = [
    { path: "/recruiter/dashboard", label: "Dashboard", icon: DashboardIcon },
    { path: "/recruiter/jobs", label: "Job Management", icon: JobIcon },
    { path: "/recruiter/applicants", label: "Applicant Management", icon: ApplicantIcon },
    { path: "/recruiter/messages", label: "Messages", icon: EmailIcon },
  ];

  const accountMenuItems = [
    { path: "/recruiter/company-profile", label: "Company Profile", icon: CompanyIcon },
    { path: "/recruiter/settings", label: "Settings", icon: SettingIcon },
  ];

  const confirmLogout = () => {
    removeToken();
    localStorage.clear();
    setShowLogoutModal(false);
    navigate("/");
  };

  const getBreadcrumbs = () => {
    const breadcrumbMap = {
      dashboard: "Dashboard",
      jobs: "Job Management",
      applicants: "Applicant Management",
      messages: "Messages",
      "company-profile": "Company Profile",
      settings: "Settings",
      "create-job": "Buat Lowongan Baru",
      "edit-job": "Edit Lowongan",
      job: "Detail Lowongan",
    };

    const segments = location.pathname
      .split("/")
      .filter(
        (x) =>
          x &&
          x !== "recruiter" &&
          !x.toUpperCase().includes("JOB-") &&
          !/^[0-9a-fA-F-]{20,}$/.test(x)
      );

    const activeJobTitle = sessionStorage.getItem("activeJobTitle");
    const activeApplicantAlias = sessionStorage.getItem("activeApplicantAlias");

    return (
      <div className="flex items-center flex-wrap text-[14px] md:text-[18px]">
        <span className="text-[#B4B2A9] font-bold">Recruiter</span>

        {location.pathname.includes("/applicant/detail/") ? (
          <span className="flex items-center flex-wrap">
            <span className="mx-2 font-normal text-[#B4B2A9]">&gt;</span>
            <span
              className="cursor-pointer hover:text-[#0B173D] transition-colors font-bold text-[#B4B2A9]"
              onClick={() => navigate("/recruiter/applicants")}
            >
              Applicant Management
            </span>
            <span className="mx-2 font-normal text-[#B4B2A9]">&gt;</span>
            <span
              className="cursor-pointer hover:text-[#0B173D] transition-colors font-bold text-[#B4B2A9] hidden sm:inline"
              onClick={() => navigate(-1)}
            >
              {activeJobTitle || "Daftar Pelamar"}
            </span>
            <span className="mx-2 font-normal text-[#B4B2A9] hidden sm:inline">&gt;</span>
            <span className="text-[#0B173D] font-bold">
              {activeApplicantAlias || "Detail Pelamar"}
            </span>
          </span>
        ) : location.pathname.includes("/applicants/list/") ? (
          <span className="flex items-center flex-wrap">
            <span className="mx-2 font-normal text-[#B4B2A9]">&gt;</span>
            <span
              className="cursor-pointer hover:text-[#0B173D] transition-colors font-bold text-[#B4B2A9]"
              onClick={() => navigate("/recruiter/applicants")}
            >
              Applicant Management
            </span>
            <span className="mx-2 font-normal text-[#B4B2A9]">&gt;</span>
            <span className="text-[#0B173D] font-bold">
              {activeJobTitle || "Daftar Pelamar"}
            </span>
          </span>
        ) : (
          segments.map((name, index) => {
            const isLast = index === segments.length - 1;
            const displayName =
              breadcrumbMap[name.toLowerCase()] ||
              name.charAt(0).toUpperCase() + name.slice(1).replace(/-/g, " ");
            return (
              <span key={name} className="flex items-center">
                <span className="mx-2 font-normal text-[#B4B2A9]">&gt;</span>
                {isLast ? (
                  <span className="text-[#0B173D] font-bold">{displayName}</span>
                ) : (
                  <span
                    className="cursor-pointer hover:text-[#0B173D] transition-colors font-bold text-[#B4B2A9]"
                    onClick={() => navigate(`/recruiter/${name}`)}
                  >
                    {displayName}
                  </span>
                )}
              </span>
            );
          })
        )}
      </div>
    );
  };

  const renderMenuItem = (item) => {
    const isActive =
      location.pathname.startsWith(item.path) ||
      (item.path === "/recruiter/jobs" &&
        (location.pathname.includes("edit-job") ||
          location.pathname.includes("job/") ||
          location.pathname.includes("create-job"))) ||
      (item.path === "/recruiter/applicants" &&
        (location.pathname.includes("/applicants/list/") ||
          location.pathname.includes("/applicant/detail/")));

    return (
      <Link
        key={item.path}
        to={item.path}
        onClick={() => setSidebarOpen(false)}
        className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-[14px] font-medium ${
          isActive
            ? "bg-[#1E42AC] text-white shadow-md"
            : "text-white/70 hover:bg-white/10 hover:text-white"
        }`}
      >
        <img
          src={item.icon}
          alt={item.label}
          className={`w-5 h-5 object-contain brightness-0 invert transition-opacity ${
            isActive ? "opacity-100" : "opacity-70"
          }`}
        />
        {item.label}
      </Link>
    );
  };

  return (
    <div
      className="flex w-full min-h-screen bg-[#FBFAFF]"
      style={{ fontFamily: "'Poppins', sans-serif" }}
    >
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`w-[260px] bg-[#0B173D] text-white fixed h-full flex flex-col z-50 shadow-xl transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="h-[80px] px-6 flex items-center justify-between border-b border-white/10 w-full shrink-0">
          <h1
            className="text-2xl font-bold text-white cursor-pointer"
            onClick={() => {
              setSidebarOpen(false);
              navigate("/recruiter/dashboard");
            }}
          >
            Cogni<span className="text-[#FFFFFF]">Job</span>
          </h1>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-white/70 hover:text-white cursor-pointer"
            aria-label="Tutup menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 flex flex-col gap-6 overflow-y-auto px-4 py-8 scrollbar-hide">
          <div className="flex flex-col gap-1">
            <h3 className="px-4 text-[11px] font-extrabold text-[#8A95A5] uppercase tracking-widest mb-2">
              Main Menu
            </h3>
            {mainMenuItems.map(renderMenuItem)}
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="px-4 text-[11px] font-extrabold text-[#8A95A5] uppercase tracking-widest mb-2">
              Account
            </h3>
            {accountMenuItems.map(renderMenuItem)}

            <button
              type="button"
              onClick={() => setShowLogoutModal(true)}
              className="flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-[14px] font-medium text-white/70 hover:bg-red-500/20 hover:text-red-400 cursor-pointer text-left w-full"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-[260px] min-h-screen flex flex-col min-w-0">
        <header className="w-full h-[80px] bg-white px-4 md:px-8 flex justify-between items-center border-b border-black/5 sticky top-0 z-30 shadow-sm gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-xl border border-black/10 text-[#0B173D] hover:bg-gray-50 cursor-pointer shrink-0"
              aria-label="Buka menu"
            >
              <Menu size={20} />
            </button>
            <div className="truncate">{getBreadcrumbs()}</div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate("/recruiter/create-job")}
              className="px-4 md:px-5 h-10 bg-[#0B173D] text-white font-semibold text-[13px] rounded-full hover:bg-[#1E42AC] transition-all flex items-center gap-1.5 shadow-md shadow-[#0B173D]/20 cursor-pointer"
            >
              <span className="text-lg leading-none">+</span>
              <span className="hidden sm:inline">Buat job</span>
              <span className="sm:hidden">Job</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto bg-[#FBFAFF]">
          <Outlet />
        </div>
      </main>

      {/* Modal Konfirmasi Logout */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B173D]/40 backdrop-blur-[2px] px-4">
          <div className="bg-white w-full max-w-[400px] rounded-[20px] p-8 shadow-2xl flex flex-col items-center text-center">
            <div className="w-14 h-14 bg-[#FEE2E2] rounded-full flex items-center justify-center mb-4">
              <AlertTriangle size={28} className="text-[#B91C1C]" />
            </div>
            <h2 className="text-[18px] font-bold text-[#0B173D] mb-2">Keluar dari Akun?</h2>
            <p className="text-[13px] text-gray-500 mb-6">
              Apakah kamu yakin ingin keluar dari dashboard recruiter CogniJob?
            </p>
            <div className="flex gap-3 w-full">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 py-2.5 border border-gray-300 text-[#0B173D] rounded-xl text-[13px] font-semibold hover:bg-gray-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmLogout}
                className="flex-1 py-2.5 bg-[#B91C1C] text-white rounded-xl text-[13px] font-semibold hover:bg-red-700 cursor-pointer"
              >
                Ya, Keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
