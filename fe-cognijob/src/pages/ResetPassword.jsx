import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Loader2, CheckCircle2 } from 'lucide-react';
import LockIconImg from '../assets/AuthPages/LockIcon.png';
import { resetPassword } from '../services/authServices';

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

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!token) {
      setErrorMessage('Token atur ulang kata sandi tidak ditemukan di tautan.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorMessage('Kata sandi baru minimal 8 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setLoading(true);
    try {
      await resetPassword({ token, newPassword });
      setSuccess(true);
    } catch (error) {
      setErrorMessage(
        error?.response?.data?.message || 'Token tidak valid atau sudah kedaluwarsa.'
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
        className="w-full max-w-[420px] flex flex-col px-8 sm:px-10 py-10 relative"
        style={cardStyle}
      >
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="absolute top-6 left-6 hover:opacity-60 transition-opacity cursor-pointer"
          aria-label="Kembali ke Login"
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

        {success ? (
          <div className="flex flex-col items-center text-center mt-4">
            <CheckCircle2 size={52} className="text-[#328C4A] mb-4" />
            <h2 className="text-[20px] font-bold text-[#0B173D] mb-2">
              Kata Sandi Diperbarui!
            </h2>
            <p className="text-[13px] text-gray-600 mb-6">
              Kata sandi akun CogniJob kamu berhasil diatur ulang. Silakan masuk dengan kata sandi baru.
            </p>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="w-full flex items-center justify-center hover:opacity-95 transition-all cursor-pointer"
              style={btnPrimaryStyle}
            >
              Masuk Sekarang
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="w-full flex flex-col">
            <h2
              className="text-center mt-3 mb-1"
              style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: '22px', color: '#000000' }}
            >
              Atur Ulang Kata Sandi
            </h2>
            <p
              className="text-center mb-6"
              style={{ fontFamily: 'Poppins', fontWeight: 400, fontSize: '13px', color: '#000000' }}
            >
              Masukkan kata sandi baru untuk akun CogniJob kamu.
            </p>

            <div className="flex flex-col gap-4 mb-4">
              <div
                className="flex items-center gap-3 px-4 w-full"
                style={{ ...inputStyle, border: '1px solid #CFD6F0' }}
              >
                <img src={LockIconImg} alt="" width={16} height={16} className="shrink-0 opacity-60" />
                <input
                  type={showPw ? 'text' : 'password'}
                  placeholder="Kata sandi baru (min. 8 karakter)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="flex-1 bg-transparent outline-none text-[14px] text-[#333]"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="text-[#9197A8] hover:text-[#0B173D] cursor-pointer"
                >
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <div
                className="flex items-center gap-3 px-4 w-full"
                style={{ ...inputStyle, border: '1px solid #CFD6F0' }}
              >
                <img src={LockIconImg} alt="" width={16} height={16} className="shrink-0 opacity-60" />
                <input
                  type={showPw ? 'text' : 'password'}
                  placeholder="Konfirmasi kata sandi baru"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="flex-1 bg-transparent outline-none text-[14px] text-[#333]"
                />
              </div>

              {errorMessage && (
                <p className="text-[12px] text-[#EF4444] font-medium">{errorMessage}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 hover:opacity-95 transition-all mt-2 mb-4 disabled:opacity-60 cursor-pointer"
              style={btnPrimaryStyle}
            >
              {loading && <Loader2 size={18} className="animate-spin" />}
              {loading ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
