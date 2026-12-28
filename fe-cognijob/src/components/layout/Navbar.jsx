import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { getToken, getUser } from '../../utils/storage';

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeNav, setActiveNav] = useState('main');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const token = getToken();
  const user = getUser();
  const isLanding = location.pathname === '/';

  useEffect(() => {
    if (!isLanding) return;
    const handleScroll = () => {
      const sections = ['main', 'cara-kerja', 'keunggulan', 'faq'];
      const scrollPosition = window.scrollY + 120;

      sections.forEach((id) => {
        const element = document.getElementById(id);
        if (
          element &&
          scrollPosition >= element.offsetTop &&
          scrollPosition < element.offsetTop + element.offsetHeight
        ) {
          setActiveNav(id);
        }
      });
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isLanding]);

  const handleDashboardRedirect = () => {
    if (user?.role === 'recruiter') navigate('/recruiter/dashboard');
    else navigate('/jobseeker/joblisting');
  };

  const handleAnchorClick = (sectionId) => {
    setMobileMenuOpen(false);
    setActiveNav(sectionId);
    if (!isLanding) {
      navigate('/');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <nav className="fixed top-0 left-0 w-full z-50 transition-all duration-300 backdrop-blur-md bg-[#E6CDEE]/30 px-6 md:px-12 lg:px-20 py-4 md:py-5 border-b border-black/20">
      <div className="flex items-center justify-between max-w-[1280px] mx-auto">
        {/* Logo */}
        <div
          className="font-semibold text-xl cursor-pointer flex items-center"
          style={{ fontFamily: 'Poppins' }}
          onClick={() => navigate('/')}
        >
          <span className="text-[#0B173D]">Cogni</span>
          <span className="text-[#1E42AC]">Job</span>
        </div>

        {/* Menu Navigasi Desktop */}
        <div className="hidden lg:flex font-semibold items-center gap-8">
          <button
            type="button"
            onClick={() => navigate('/jobs')}
            className={`font-semibold text-[16px] transition-colors cursor-pointer bg-transparent border-none ${
              location.pathname.startsWith('/jobs')
                ? 'text-[#1E42AC]'
                : 'text-[#000000] hover:text-[#1E42AC]'
            }`}
          >
            Jobs
          </button>
          <button
            type="button"
            onClick={() => navigate('/companies')}
            className={`font-semibold text-[16px] transition-colors cursor-pointer bg-transparent border-none ${
              location.pathname.startsWith('/companies')
                ? 'text-[#1E42AC]'
                : 'text-[#000000] hover:text-[#1E42AC]'
            }`}
          >
            Company
          </button>
          {[
            { label: 'Cara Kerja', id: 'cara-kerja' },
            { label: 'Keunggulan', id: 'keunggulan' },
            { label: 'FAQ', id: 'faq' },
          ].map((item) => {
            const isActive = isLanding && activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleAnchorClick(item.id)}
                className={`font-semibold text-[16px] transition-colors cursor-pointer bg-transparent border-none ${
                  isActive ? 'text-[#1E42AC]' : 'text-[#000000] hover:text-[#1E42AC]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Tombol Aksi Desktop */}
        <div className="hidden lg:flex items-center gap-3">
          {token && user ? (
            <button
              type="button"
              onClick={handleDashboardRedirect}
              className="px-7 py-2 rounded-full bg-[#0B173D] text-[#CDD6EE] font-medium text-[16px] hover:opacity-90 transition-all shadow-md cursor-pointer"
            >
              Dashboard
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="px-7 py-2 rounded-full bg-[#EBECF0] border border-[#1E42AC]/20 text-[#0B173D] font-medium text-[16px] hover:bg-white/85 transition-all cursor-pointer"
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="px-7 py-2 rounded-full bg-[#0B173D] text-[#CDD6EE] font-medium text-[16px] hover:opacity-90 transition-all shadow-md cursor-pointer"
              >
                Daftar
              </button>
            </>
          )}
        </div>

        {/* Hamburger Mobile */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="lg:hidden p-2 rounded-xl bg-white/70 text-[#0B173D] cursor-pointer"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden mt-4 bg-white/95 rounded-2xl p-5 shadow-xl border border-black/10 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              navigate('/jobs');
            }}
            className="text-left font-semibold text-[15px] text-[#0B173D] py-1.5"
          >
            Jobs
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              navigate('/companies');
            }}
            className="text-left font-semibold text-[15px] text-[#0B173D] py-1.5"
          >
            Company
          </button>
          <button
            type="button"
            onClick={() => handleAnchorClick('cara-kerja')}
            className="text-left font-semibold text-[15px] text-[#0B173D] py-1.5"
          >
            Cara Kerja
          </button>
          <button
            type="button"
            onClick={() => handleAnchorClick('keunggulan')}
            className="text-left font-semibold text-[15px] text-[#0B173D] py-1.5"
          >
            Keunggulan
          </button>
          <button
            type="button"
            onClick={() => handleAnchorClick('faq')}
            className="text-left font-semibold text-[15px] text-[#0B173D] py-1.5"
          >
            FAQ
          </button>
          <div className="border-t border-gray-200 pt-3 flex gap-3">
            {token && user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleDashboardRedirect();
                }}
                className="w-full py-2.5 rounded-full bg-[#0B173D] text-white font-semibold text-[14px]"
              >
                Buka Dashboard
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/login');
                  }}
                  className="flex-1 py-2.5 rounded-full bg-[#EBECF0] border border-[#1E42AC]/20 text-[#0B173D] font-semibold text-[14px]"
                >
                  Masuk
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/register');
                  }}
                  className="flex-1 py-2.5 rounded-full bg-[#0B173D] text-white font-semibold text-[14px]"
                >
                  Daftar
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
