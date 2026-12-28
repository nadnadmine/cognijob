import { useState, useEffect } from 'react';
import {
  User,
  Lock,
  Sliders,
  Mail,
  Megaphone,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import {
  fetchUserProfile,
  updateUserProfile,
  changePassword,
  getRecruiterPreferences,
  updateRecruiterPreferences,
} from '../../services/userServices';

export default function Settings() {
  const [activeTab, setActiveTab] = useState('account');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingSecurity, setSavingSecurity] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [securityFeedback, setSecurityFeedback] = useState({ type: '', text: '' });

  const [savedData, setSavedData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    notificationNewApplicants: true,
    notificationMarketing: false,
  });

  const [formData, setFormData] = useState({ ...savedData });

  // Security state
  const [isSecurityEditing, setIsSecurityEditing] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  const [showWarning, setShowWarning] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        setLoading(true);
        const [profileRes, prefsRes] = await Promise.all([
          fetchUserProfile(),
          getRecruiterPreferences().catch(() => null),
        ]);

        const u = profileRes.data?.data;
        const p = prefsRes?.data?.data;

        const nameParts = (u?.name || '').trim().split(/\s+/);
        const initial = {
          firstName: u?.firstName || nameParts[0] || '',
          lastName: u?.lastName || nameParts.slice(1).join(' ') || '',
          email: u?.email || '',
          notificationNewApplicants: p?.notificationNewApplicants ?? true,
          notificationMarketing: p?.notificationMarketing ?? false,
        };
        setSavedData(initial);
        setFormData(initial);
      } catch {
        setFeedback({ type: 'error', text: 'Gagal memuat data pengaturan akun.' });
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const confirmDiscardChanges = () => {
    setFormData({ ...savedData });
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setIsSecurityEditing(false);
    setShowWarning(false);
    setFeedback({ type: '', text: '' });
  };

  const handleSaveChanges = async () => {
    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      await Promise.all([
        updateUserProfile({
          firstName: formData.firstName.trim() || undefined,
          lastName: formData.lastName.trim() || undefined,
        }),
        updateRecruiterPreferences({
          notificationNewApplicants: formData.notificationNewApplicants,
          notificationMarketing: formData.notificationMarketing,
        }),
      ]);
      setSavedData({ ...formData });
      setFeedback({ type: 'success', text: 'Perubahan pengaturan akun & preferensi berhasil disimpan!' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Gagal menyimpan perubahan pengaturan.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateSecurity = async () => {
    setSecurityFeedback({ type: '', text: '' });
    if (!currentPassword) {
      setSecurityFeedback({ type: 'error', text: 'Masukkan kata sandi saat ini.' });
      return;
    }
    if (newPassword.length < 8) {
      setSecurityFeedback({ type: 'error', text: 'Kata sandi baru minimal 8 karakter.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setSecurityFeedback({ type: 'error', text: 'Konfirmasi kata sandi baru tidak cocok.' });
      return;
    }

    setSavingSecurity(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setIsSecurityEditing(false);
      setSecurityFeedback({ type: 'success', text: 'Kata sandi berhasil diperbarui!' });
    } catch (err) {
      setSecurityFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Kata sandi saat ini tidak sesuai.',
      });
    } finally {
      setSavingSecurity(false);
    }
  };

  const scrollToSection = (id) => {
    setActiveTab(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader2 size={36} className="animate-spin text-[#1E42AC]" />
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col min-h-screen pb-10 animate-fade-in font-poppins relative">
      {/* Modal Discard */}
      {showWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B173D]/40 backdrop-blur-sm px-4">
          <div className="bg-white w-full max-w-[400px] rounded-[16px] shadow-2xl p-8 flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-5">
              <AlertTriangle className="text-[#AD4141]" size={32} />
            </div>
            <h3 className="text-[18px] font-bold text-[#AD4141] mb-2">Buang Semua Perubahan?</h3>
            <p className="text-[14px] text-gray-600 font-medium mb-8 leading-relaxed">
              Semua perubahan yang belum disimpan akan dikembalikan ke data tersimpan.
            </p>
            <div className="flex gap-3 w-full">
              <button
                type="button"
                onClick={() => setShowWarning(false)}
                className="flex-1 py-2.5 rounded-lg text-[13px] font-semibold text-gray-700 bg-white border border-[#AD4141] hover:bg-red-50 cursor-pointer"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={confirmDiscardChanges}
                className="flex-1 py-2.5 rounded-lg text-[13px] font-semibold bg-[#AD4141] text-white hover:opacity-90 cursor-pointer"
              >
                Buang Perubahan
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="w-full max-w-[1000px] mx-auto px-4 md:px-8 pt-8">
        <div className="mb-8">
          <h1 className="text-[24px] font-bold text-[#0B173D]">Account Settings</h1>
          <p className="text-[14px] md:text-[15px] text-[#0B173D]/80 mt-1">
            Atur preferensi, keamanan, dan akun Anda agar proses rekrutmen tetap berjalan optimal.
          </p>
        </div>

        {feedback.text && (
          <div
            className={`mb-6 px-4 py-3 rounded-xl text-sm font-medium ${
              feedback.type === 'success'
                ? 'bg-[#D1FADF] text-[#027A48]'
                : 'bg-[#FEE2E2] text-[#B91C1C]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="flex flex-col md:flex-row gap-8 items-start relative">
          {/* Inner Sidebar */}
          <div className="w-full md:w-[200px] shrink-0 flex md:flex-col gap-1.5 md:sticky md:top-8 overflow-x-auto">
            {[
              { id: 'account', label: 'Account', icon: <User size={18} /> },
              { id: 'security', label: 'Security', icon: <Lock size={18} /> },
              { id: 'preferences', label: 'Preferences', icon: <Sliders size={18} /> },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => scrollToSection(tab.id)}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl font-bold text-[14px] transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#EDF0F9] text-[#112664]'
                    : 'text-[#0B173D]/70 hover:bg-gray-100'
                }`}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          {/* Forms Area */}
          <div className="flex-1 w-full flex flex-col gap-8">
            {/* Section 1: Account Identity */}
            <div id="account" className="bg-[#F3EBF7] rounded-[16px] p-6 md:p-7 w-full border border-black/5 scroll-mt-8">
              <h2 className="text-[20px] font-bold text-[#0B173D] mb-1">Account Identity</h2>
              <p className="text-[13px] md:text-[14px] text-[#000000]/70 mb-6">
                Perbarui nama profil recruiter pada workspace Anda.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="flex flex-col gap-2">
                  <label className="text-[11px] font-bold text-[#B4B2A9] uppercase tracking-wider">
                    FIRST NAME
                  </label>
                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => handleChange('firstName', e.target.value)}
                    className="w-full bg-white border-none rounded-xl px-4 py-3 text-[14px] font-medium text-[#111C2D] outline-none focus:ring-2 focus:ring-[#1E42AC]/30 shadow-sm"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-[11px] font-bold text-[#B4B2A9] uppercase tracking-wider">
                    LAST NAME
                  </label>
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => handleChange('lastName', e.target.value)}
                    className="w-full bg-white border-none rounded-xl px-4 py-3 text-[14px] font-medium text-[#111C2D] outline-none focus:ring-2 focus:ring-[#1E42AC]/30 shadow-sm"
                  />
                </div>

                <div className="sm:col-span-2 flex flex-col gap-2">
                  <label className="text-[11px] font-bold text-[#B4B2A9] uppercase tracking-wider">
                    EMAIL ADDRESS
                  </label>
                  <input
                    type="email"
                    disabled
                    value={formData.email}
                    className="w-full bg-white/70 border-none rounded-xl px-4 py-3 text-[14px] font-medium text-gray-500 outline-none shadow-sm"
                  />
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <CheckCircle2 size={12} className="text-[#3525CD]" />
                    <span className="text-[11px] text-[#3525CD] font-medium">Primary Verified Address</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Security */}
            <div id="security" className="bg-[#EDF0F9] rounded-[16px] p-6 md:p-7 w-full border border-black/5 scroll-mt-8">
              <div className="flex justify-between items-start gap-3 mb-6">
                <div>
                  <h2 className="text-[20px] font-bold text-[#0B173D] mb-1">Security</h2>
                  <p className="text-[13px] md:text-[14px] text-[#000000]/70">
                    Perbarui kata sandi untuk menjaga keamanan dashboard Anda.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsSecurityEditing(!isSecurityEditing);
                    setSecurityFeedback({ type: '', text: '' });
                  }}
                  className="bg-white border border-black/10 text-[#0B173D] px-5 py-1.5 rounded-lg text-[13px] font-semibold hover:bg-gray-50 shadow-sm cursor-pointer shrink-0"
                >
                  {isSecurityEditing ? 'Cancel' : 'Edit'}
                </button>
              </div>

              <div className="flex flex-col gap-4 max-w-[512px]">
                <div className="flex flex-col gap-2">
                  <label className="text-[11px] font-bold text-[#B4B2A9] uppercase tracking-wider">
                    CURRENT PASSWORD
                  </label>
                  <input
                    type="password"
                    disabled={!isSecurityEditing}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Masukkan kata sandi saat ini"
                    className="w-full bg-white border-none rounded-xl px-4 py-3 text-[14px] text-gray-700 outline-none shadow-sm disabled:bg-white/60"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-[11px] font-bold text-[#B4B2A9] uppercase tracking-wider">
                    NEW PASSWORD
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPw ? 'text' : 'password'}
                      disabled={!isSecurityEditing}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimal 8 karakter"
                      className="w-full bg-white border-none rounded-xl px-4 py-3 text-[14px] text-gray-700 outline-none pr-10 shadow-sm disabled:bg-white/60"
                    />
                    <button
                      type="button"
                      disabled={!isSecurityEditing}
                      onClick={() => setShowNewPw(!showNewPw)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#1E42AC] disabled:opacity-50 cursor-pointer"
                    >
                      {showNewPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-[11px] font-bold text-[#B4B2A9] uppercase tracking-wider">
                    CONFIRM PASSWORD
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPw ? 'text' : 'password'}
                      disabled={!isSecurityEditing}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi kata sandi baru"
                      className="w-full bg-white border-none rounded-xl px-4 py-3 text-[14px] text-gray-700 outline-none pr-10 shadow-sm disabled:bg-white/60"
                    />
                    <button
                      type="button"
                      disabled={!isSecurityEditing}
                      onClick={() => setShowConfirmPw(!showConfirmPw)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#1E42AC] disabled:opacity-50 cursor-pointer"
                    >
                      {showConfirmPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {securityFeedback.text && (
                  <p
                    className={`text-xs font-semibold ${
                      securityFeedback.type === 'success' ? 'text-[#027A48]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {securityFeedback.text}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleUpdateSecurity}
                  disabled={!isSecurityEditing || savingSecurity}
                  className={`w-fit px-5 py-2.5 rounded-xl text-[14px] font-semibold transition-all mt-1 shadow-sm ${
                    isSecurityEditing
                      ? 'bg-[#1E42AC] text-white hover:bg-[#153285] cursor-pointer'
                      : 'bg-[#1E42AC]/40 text-white/70 cursor-not-allowed'
                  }`}
                >
                  {savingSecurity ? 'Memperbarui...' : 'Update Security Credentials'}
                </button>
              </div>
            </div>

            {/* Section 3: Preferences */}
            <div id="preferences" className="bg-[#F0EBFA] rounded-[16px] p-6 md:p-7 w-full border border-black/5 scroll-mt-8">
              <h2 className="text-[20px] font-bold text-[#0B173D] mb-1">Preferences</h2>
              <p className="text-[13px] md:text-[14px] text-[#000000]/70 mb-6">
                Atur notifikasi pelamar baru serta pembaruan sistem.
              </p>

              <div className="flex flex-col gap-3">
                <div className="bg-white rounded-2xl p-5 flex items-center justify-between gap-4 shadow-sm border border-black/5">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-[#EAE6F9] flex items-center justify-center shrink-0">
                      <Mail className="text-[#3525CD]" size={18} />
                    </div>
                    <div>
                      <h3 className="font-bold text-[#111C2D] text-[14px] md:text-[15px]">
                        Notifications for new applicants
                      </h3>
                      <p className="text-gray-500 text-[12px] md:text-[13px] mt-0.5">
                        Terima pemberitahuan setiap kali ada pelamar baru masuk.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleChange('notificationNewApplicants', !formData.notificationNewApplicants)
                    }
                    className={`w-11 h-6 rounded-full flex items-center px-1 cursor-pointer shrink-0 transition-colors ${
                      formData.notificationNewApplicants ? 'bg-[#3525CD]' : 'bg-[#D8E3FB]'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${
                        formData.notificationNewApplicants ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="bg-white rounded-2xl p-5 flex items-center justify-between gap-4 shadow-sm border border-black/5">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-[#FCEBE1] flex items-center justify-center shrink-0">
                      <Megaphone className="text-[#C65A2C]" size={18} />
                    </div>
                    <div>
                      <h3 className="font-bold text-[#111C2D] text-[14px] md:text-[15px]">
                        Marketing &amp; Product Updates
                      </h3>
                      <p className="text-gray-500 text-[12px] md:text-[13px] mt-0.5">
                        Dapatkan informasi fitur terbaru dan tips rekrutmen bebas bias.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleChange('notificationMarketing', !formData.notificationMarketing)
                    }
                    className={`w-11 h-6 rounded-full flex items-center px-1 cursor-pointer shrink-0 transition-colors ${
                      formData.notificationMarketing ? 'bg-[#3525CD]' : 'bg-[#D8E3FB]'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${
                        formData.notificationMarketing ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-end gap-5 mt-2 pt-4">
              <button
                type="button"
                onClick={() => setShowWarning(true)}
                className="text-[14px] font-semibold text-[#0B173D] hover:text-[#AD4141] transition-all cursor-pointer"
              >
                Buang Semua Perubahan
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveChanges}
                className="px-6 py-2.5 rounded-lg text-[14px] font-semibold bg-[#1E42AC] text-white hover:bg-[#153285] transition-all shadow-md disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Semua Perubahan'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
