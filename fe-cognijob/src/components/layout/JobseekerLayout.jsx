import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import {
  Bell,
  User,
  LayoutGrid,
  Building2,
  Mail,
  BriefcaseBusiness,
  Settings,
  LogOut,
  Menu,
  X,
  AlertTriangle,
} from 'lucide-react';
import { removeToken } from '../../utils/storage';
import { fetchNotifications } from '../../services/notificationServices';

const UUID_REGEX = /^[0-9a-fA-F-]{20,}$/;

export default function JobseekerLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const menuItems = [
    { path: '/jobseeker/joblisting', label: 'Job Listing', icon: <LayoutGrid size={20} /> },
    { path: '/jobseeker/companies', label: 'Companies', icon: <Building2 size={20} /> },
    { path: '/jobseeker/messages', label: 'Messages', icon: <Mail size={20} /> },
    { path: '/jobseeker/applicant-status', label: 'Applicant Status', icon: <BriefcaseBusiness size={20} /> },
  ];

  const accountItems = [
    { path: '/jobseeker/profile', label: 'Profile', icon: <User size={20} /> },
    { path: '/jobseeker/settings', label: 'Settings', icon: <Settings size={20} /> },
  ];

  useEffect(() => {
    let mounted = true;
    const loadUnread = async () => {
      try {
        const res = await fetchNotifications({ limit: 1 });
        if (mounted && res.data?.success) {
          setUnreadCount(res.data.data?.unreadCount || 0);
        }
      } catch {
        // Silent fail on badge polling
      }
    };
    loadUnread();
    const timer = setInterval(loadUnread, 30000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [location.pathname]);

  const confirmLogout = () => {
    removeToken();
    localStorage.clear();
    setShowLogoutModal(false);
    navigate('/');
  };

  const getBreadcrumbs = () => {
    const breadcrumbMap = {
      joblisting: 'Job Listing',
      companies: 'Companies',
      messages: 'Messages',
      'applicant-status': 'Applicant Status',
      profile: 'Profile',
      editprofile: 'Edit Profile',
      notifications: 'Notifications',
      settings: 'Settings',
      lamar: 'Lamar',
    };

    const segments = location.pathname.split('/').filter((x) => x && x !== 'jobseeker');

    return (
      <div className="flex items-center flex-wrap text-[14px] md:text-[18px]">
        <span className="text-[#B4B2A9] font-bold">Job Seeker</span>
        {segments.map((name, index) => {
          const isLast = index === segments.length - 1;
          const prevSegment = segments[index - 1];

          let displayName =
            breadcrumbMap[name.toLowerCase()] ||
            name.charAt(0).toUpperCase() + name.slice(1);

          if (prevSegment === 'joblisting' && (UUID_REGEX.test(name) || !isNaN(name))) {
            displayName = location.state?.jobTitle || 'Detail Pekerjaan';
          } else if (prevSegment === 'companies' && UUID_REGEX.test(name)) {
            displayName = location.state?.companyName || 'Detail Perusahaan';
          }

          const urlPath = `/jobseeker/${segments.slice(0, index + 1).join('/')}`;

          return (
            <span key={urlPath} className="flex items-center">
              <span className="mx-2 font-normal text-[#B4B2A9]">&gt;</span>
              {isLast ? (
                <span className="text-[#0B173D] font-bold">{displayName}</span>
              ) : (
                <span
                  className="cursor-pointer hover:text-[#0B173D] transition-colors font-bold text-[#B4B2A9]"
                  onClick={() => navigate(urlPath, { state: location.state })}
                >
                  {displayName}
                </span>
              )}
            </span>
          );
        })}
      </div>
    );
  };

  const renderLink = (item) => {
    const isActive =
      location.pathname.startsWith(item.path) ||
      (item.path === '/jobseeker/profile' && location.pathname.startsWith('/jobseeker/editprofile'));
    return (
      <Link
        key={item.path}
        to={item.path}
        onClick={() => setSidebarOpen(false)}
        className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-[14px] font-medium ${
          isActive
            ? 'bg-[#1E42AC] text-white shadow-md'
            : 'text-white/70 hover:bg-white/10 hover:text-white'
        }`}
      >
        {item.icon}
        {item.label}
      </Link>
    );
  };

  const isNotifActive = location.pathname === '/jobseeker/notifications';
  const isProfileActive =
    location.pathname === '/jobseeker/profile' ||
    location.pathname === '/jobseeker/editprofile';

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

      {/* SIDEBAR */}
      <aside
        className={`w-[260px] bg-[#0B173D] text-white fixed h-full flex flex-col z-50 shadow-xl transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="h-[80px] px-6 flex items-center justify-between border-b border-white/10 w-full shrink-0">
          <h1
            className="text-2xl font-bold text-white cursor-pointer"
            onClick={() => {
              setSidebarOpen(false);
              navigate('/jobseeker/joblisting');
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
            {menuItems.map(renderLink)}
          </div>

          <div className="flex flex-col gap-1">
            <h3 className="px-4 text-[11px] font-extrabold text-[#8A95A5] uppercase tracking-widest mb-2">
              Account
            </h3>
            {accountItems.map(renderLink)}
            <button
              type="button"
              onClick={() => setShowLogoutModal(true)}
              className="flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-[14px] font-medium text-white/70 hover:bg-red-500/20 hover:text-red-400 cursor-pointer text-left w-full"
            >
              <LogOut size={20} />
              Logout
            </button>
          </div>
        </nav>
      </aside>

      {/* CONTENT AREA */}
      <main className="flex-1 md:ml-[260px] min-h-screen flex flex-col min-w-0">
        {/* HEADER */}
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
              onClick={() => navigate('/jobseeker/notifications')}
              aria-label="Notifikasi"
              className={`relative w-10 h-10 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                isNotifActive
                  ? 'bg-[#0B173D] border-[#0B173D] text-white'
                  : 'bg-[#FBFAFF] border-[#0B173D]/20 text-[#0B173D] hover:bg-[#EAECF9]'
              }`}
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-[#EF4444] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('/jobseeker/profile')}
              aria-label="Profil"
              className={`w-10 h-10 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                isProfileActive
                  ? 'bg-[#0B173D] border-[#0B173D] text-white'
                  : 'bg-[#FBFAFF] border-[#0B173D]/20 text-[#0B173D] hover:bg-[#EAECF9]'
              }`}
            >
              <User size={18} />
            </button>
          </div>
        </header>

        {/* OUTLET */}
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
              Apakah kamu yakin ingin keluar dari akun CogniJob kamu?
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
