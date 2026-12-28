import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import LockIconImg from '../assets/AuthPages/LockIcon.png';
import EmailIconImg from '../assets/AuthPages/EmailIcon.png';
import { Eye, EyeOff, Loader2, CheckCircle2 } from 'lucide-react';
import { login, forgotPassword } from '../services/authServices';

const bgGradient = 'linear-gradient(180deg, #E6CDEE 25.96%, #D6CDEE 50.48%, #CDD6EE 77.88%)';

const cardStyle = {
  background: '#EBECF0',
  border: '1px solid rgba(0,0,0,0.5)',
  boxShadow: '0px 4px 4px rgba(0,0,0,0.25)',
  borderRadius: '20px',
};

const inputStyle = {
  background: '#FFFFFF',
  boxShadow: '0px 4px 4px rgba(0,0,0,0.25)',
  borderRadius: '8px',
  height: '44px',
};

const btnPrimaryStyle = {
  background: '#0B173D',
  borderRadius: '8px',
  height: '44px',
  fontFamily: 'Poppins',
  fontWeight: 500,
  fontSize: '16px',
  color: '#FFFFFF',
};

function InputField({ icon, placeholder, type = 'text', name, value, onChange, rightEl, hasError }) {
  return (
    <div
      className="flex items-center gap-3 px-4 w-full transition-colors"
      style={{
        ...inputStyle,
        border: hasError ? '1px solid #EF4444' : '1px solid #CFD6F0',
      }}
    >
      {icon && (
        <img src={icon} alt="" width={16} height={16} className="shrink-0 opacity-60" />
      )}
      <input
        type={type}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className="flex-1 bg-transparent outline-none w-full"
        style={{ fontFamily: 'Poppins', fontSize: '14px', color: '#333' }}
      />
      {rightEl && rightEl}
    </div>
  );
}

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [view, setView] = useState('login');
  const [showPw, setShowPw] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [devResetToken, setDevResetToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    email: '',
    password: '',
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errorMessage) setErrorMessage('');
  };

  const handleLogin = async (e) => {
    if (e) e.preventDefault();

    if (!form.email.trim() || !form.password) {
      setErrorMessage('Mohon isi email dan kata sandi.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      const response = await login({
        email: form.email.trim(),
        password: form.password,
      });

      const user = response?.data?.user || response?.user;
      const userRole = user?.role;
      const fromPath = location.state?.from?.pathname;

      if (userRole === 'recruiter') {
        navigate(fromPath && fromPath.startsWith('/recruiter') ? fromPath : '/recruiter/dashboard', {
          replace: true,
        });
      } else if (userRole === 'job_seeker' || userRole === 'jobseeker') {
        navigate(fromPath && fromPath.startsWith('/jobseeker') ? fromPath : '/jobseeker/joblisting', {
          replace: true,
        });
      } else {
        setErrorMessage('Role akun tidak dikenali. Hubungi admin.');
      }
    } catch (error) {
      const msg = error?.response?.data?.message || 'Email atau kata sandi salah.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    if (e) e.preventDefault();
    if (!form.email.trim()) {
      setErrorMessage('Masukkan alamat email kamu terlebih dahulu.');
      return;
    }

    setLoading(true);
    setErrorMessage('');
    setResetMessage('');
    setDevResetToken('');

    try {
      const res = await forgotPassword(form.email.trim());
      setResetMessage(
        res?.message || 'Jika email terdaftar, tautan atur ulang kata sandi telah dikirim.'
      );
      if (res?.data?.resetToken) {
        setDevResetToken(res.data.resetToken);
      }
    } catch (error) {
      setErrorMessage(
        error?.response?.data?.message || 'Gagal mengirim permintaan atur ulang kata sandi.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center px-4 py-8 relative"
      style={{ background: bgGradient }}
    >
      <div
        className="w-full max-w-[420px] flex flex-col px-8 sm:px-10 py-10 relative transition-all"
        style={cardStyle}
      >
        <button
          type="button"
          onClick={() => {
            setErrorMessage('');
            setResetMessage('');
            if (view === 'forgot') setView('login');
            else navigate('/');
          }}
          className="absolute top-6 left-6 hover:opacity-60 transition-opacity cursor-pointer"
          aria-label="Kembali"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M19 12H5M5 12L12 19M5 12L12 5"
              stroke="#0B173D"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {view === 'login' ? (
          <form onSubmit={handleLogin} className="w-full flex flex-col">
            <h2
              className="text-center mt-3 mb-1"
              style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: '22px', color: '#000000' }}
            >
              Selamat datang kembali
            </h2>
            <p
              className="text-center mb-8"
              style={{ fontFamily: 'Poppins', fontWeight: 400, fontSize: '14px', color: '#000000' }}
            >
              Masuk ke akun CogniJob kamu
            </p>

            <div className="w-full flex flex-col gap-4 mb-2">
              <InputField
                icon={EmailIconImg}
                placeholder="Email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                hasError={Boolean(errorMessage)}
              />

              <InputField
                icon={LockIconImg}
                placeholder="Password"
                type={showPw ? 'text' : 'password'}
                name="password"
                value={form.password}
                onChange={handleChange}
                hasError={Boolean(errorMessage)}
                rightEl={
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="shrink-0 outline-none text-[#9197A8] hover:text-[#0B173D] transition-colors cursor-pointer"
                    aria-label="Toggle password"
                  >
                    {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                }
              />
            </div>

            <div className="w-full flex justify-between items-start gap-2 mt-1 mb-8 min-h-[20px]">
              <div className="flex-1">
                {errorMessage && (
                  <span style={{ fontFamily: 'Poppins', fontSize: '11px', color: '#EF4444', fontWeight: 500 }}>
                    {errorMessage}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setErrorMessage('');
                  setResetMessage('');
                  setView('forgot');
                }}
                style={{ fontFamily: 'Poppins', fontSize: '13px', color: '#1E42AC', fontWeight: 500 }}
                className="hover:underline cursor-pointer shrink-0 bg-transparent border-none p-0"
              >
                Lupa kata sandi?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 hover:opacity-95 transition-all mb-6 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
              style={btnPrimaryStyle}
            >
              {loading && <Loader2 size={18} className="animate-spin" />}
              {loading ? 'Memproses...' : 'Masuk'}
            </button>

            <p
              className="text-center"
              style={{ fontFamily: 'Poppins', fontWeight: 500, fontSize: '13px', color: '#000000' }}
            >
              Belum punya akun?{' '}
              <span
                onClick={() => navigate('/register')}
                className="cursor-pointer hover:underline"
                style={{ color: '#1E42AC' }}
              >
                Daftar di sini
              </span>
            </p>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="w-full flex flex-col">
            <h2
              className="text-center mt-3 mb-1"
              style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: '22px', color: '#000000' }}
            >
              Lupa Kata Sandi?
            </h2>
            <p
              className="text-center mb-6 px-2"
              style={{ fontFamily: 'Poppins', fontWeight: 400, fontSize: '13px', color: '#000000', lineHeight: '1.5' }}
            >
              Masukkan email untuk menerima link atur ulang kata sandi.
            </p>

            <div className="w-full flex flex-col gap-3 mb-4">
              <InputField
                icon={EmailIconImg}
                placeholder="Email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                hasError={Boolean(errorMessage)}
              />
              {errorMessage && (
                <p className="text-[12px] text-[#EF4444] font-medium">{errorMessage}</p>
              )}
              {resetMessage && (
                <div className="bg-[#D1FADF] border border-[#027A48]/30 rounded-xl p-3 text-[12px] text-[#027A48] flex flex-col gap-1.5">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                    <span>{resetMessage}</span>
                  </div>
                  {devResetToken && (
                    <button
                      type="button"
                      onClick={() => navigate(`/reset-password?token=${encodeURIComponent(devResetToken)}`)}
                      className="text-left underline font-semibold text-[#1E42AC] cursor-pointer"
                    >
                      Buka halaman Atur Ulang Kata Sandi sekarang →
                    </button>
                  )}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 hover:opacity-95 transition-all mb-6 mt-2 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
              style={btnPrimaryStyle}
            >
              {loading && <Loader2 size={18} className="animate-spin" />}
              {loading ? 'Mengirim...' : 'Kirim Link Atur Ulang'}
            </button>

            <p
              className="text-center"
              style={{ fontFamily: 'Poppins', fontWeight: 500, fontSize: '13px', color: '#1E42AC' }}
            >
              <span
                onClick={() => {
                  setErrorMessage('');
                  setResetMessage('');
                  setView('login');
                }}
                className="cursor-pointer hover:underline"
              >
                Masuk di sini
              </span>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
