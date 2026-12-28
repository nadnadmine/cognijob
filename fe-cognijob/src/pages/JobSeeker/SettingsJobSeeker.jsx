import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Trash2, Eye, EyeOff, AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { changePassword, deleteAccount } from '../../services/userServices';
import { removeToken } from '../../utils/storage';

export default function SettingsJobSeeker() {
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [pwFeedback, setPwFeedback] = useState({ type: '', text: '' });

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwFeedback({ type: '', text: '' });

    if (!currentPassword || newPassword.length < 8) {
      setPwFeedback({ type: 'error', text: 'Kata sandi saat ini wajib diisi dan kata sandi baru minimal 8 karakter.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwFeedback({ type: 'error', text: 'Konfirmasi kata sandi baru tidak cocok.' });
      return;
    }

    setSavingPw(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwFeedback({ type: 'success', text: 'Kata sandi berhasil diperbarui!' });
    } catch (err) {
      setPwFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'Gagal memperbarui kata sandi.',
      });
    } finally {
      setSavingPw(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
      removeToken();
      localStorage.clear();
      navigate('/');
    } catch {
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="w-full max-w-[900px] mx-auto px-4 md:px-8 py-8 font-poppins animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#0B173D]">Pengaturan Akun</h1>
        <p className="text-sm text-gray-500 mt-1">
          Kelola keamanan kata sandi dan akun CogniJob kamu.
        </p>
      </div>

      {/* Security Card */}
      <form
        onSubmit={handleChangePassword}
        className="bg-[#EDF0F9] rounded-[20px] p-6 md:p-7 border border-black/5 mb-6"
      >
        <div className="flex items-center gap-2.5 mb-2">
          <Lock size={20} className="text-[#1E42AC]" />
          <h2 className="text-[18px] font-bold text-[#0B173D]">Keamanan Kata Sandi</h2>
        </div>
        <p className="text-[13px] text-gray-600 mb-5">
          Gunakan kata sandi yang kuat (minimal 8 karakter) untuk melindungi akunmu.
        </p>

        <div className="max-w-[460px] space-y-4">
          <div>
            <label className="text-[11px] font-bold text-[#8A95A5] uppercase block mb-1.5">
              Kata Sandi Saat Ini
            </label>
            <input
              type={showPw ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full bg-white rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#1E42AC]/30 shadow-sm"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-[#8A95A5] uppercase block mb-1.5">
              Kata Sandi Baru
            </label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full bg-white rounded-xl px-4 py-3 pr-10 text-sm outline-none focus:ring-2 focus:ring-[#1E42AC]/30 shadow-sm"
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#1E42AC] cursor-pointer"
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-[#8A95A5] uppercase block mb-1.5">
              Konfirmasi Kata Sandi Baru
            </label>
            <input
              type={showPw ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-white rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#1E42AC]/30 shadow-sm"
            />
          </div>

          {pwFeedback.text && (
            <div
              className={`flex items-center gap-2 text-xs font-semibold px-3 py-2.5 rounded-xl ${
                pwFeedback.type === 'success'
                  ? 'bg-[#D1FADF] text-[#027A48]'
                  : 'bg-[#FEE2E2] text-[#B91C1C]'
              }`}
            >
              {pwFeedback.type === 'success' && <CheckCircle2 size={15} />}
              {pwFeedback.text}
            </div>
          )}

          <button
            type="submit"
            disabled={savingPw}
            className="px-6 py-2.5 bg-[#1E42AC] text-white rounded-xl text-sm font-semibold hover:bg-[#153285] transition-colors flex items-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {savingPw && <Loader2 size={16} className="animate-spin" />}
            Perbarui Kata Sandi
          </button>
        </div>
      </form>

      {/* Danger Zone */}
      <div className="bg-white rounded-[20px] p-6 border-2 border-[#FEE2E2] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-[16px] font-bold text-[#B91C1C] flex items-center gap-2">
            <Trash2 size={18} /> Hapus Akun Permanen
          </h3>
          <p className="text-[13px] text-gray-500 mt-1">
            Seluruh profil, lamaran, bookmark, dan percakapanmu akan terhapus permanen dan tidak dapat dipulihkan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowDeleteModal(true)}
          className="px-5 py-2.5 border border-[#B91C1C] text-[#B91C1C] hover:bg-[#B91C1C] hover:text-white rounded-xl text-sm font-semibold transition-colors shrink-0 cursor-pointer"
        >
          Hapus Akun
        </button>
      </div>

      {/* Modal Konfirmasi Hapus Akun */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center px-4">
          <div className="bg-white rounded-[20px] p-8 max-w-[400px] w-full text-center shadow-2xl">
            <div className="w-14 h-14 bg-[#FEE2E2] rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={28} className="text-[#B91C1C]" />
            </div>
            <h3 className="text-[18px] font-bold text-[#B91C1C] mb-2">Hapus Akun Secara Permanen?</h3>
            <p className="text-[13px] text-gray-600 mb-6">
              Tindakan ini tidak dapat dibatalkan. Semua data lamaran dan profilmu akan hilang.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 py-2.5 border border-gray-300 text-[#0B173D] rounded-xl text-sm font-semibold hover:bg-gray-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteAccount}
                className="flex-1 py-2.5 bg-[#B91C1C] text-white rounded-xl text-sm font-semibold hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
