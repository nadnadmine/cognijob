import React, { useState, useEffect, useCallback } from 'react';
import { Upload, Star, ChevronDown, Loader2, Copy, Check, Users, Globe, Mail } from 'lucide-react';
import PencilIcon from '../../assets/DashboardPages/PencilIcon.png';
import {
  getCompany,
  updateCompany,
  uploadCompanyLogo,
  getCompanyMembers,
  getCompanyRatings,
} from '../../services/companyServices';

export default function CompanyProfile() {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [copiedInvite, setCopiedInvite] = useState(false);

  const [savedData, setSavedData] = useState(null);
  const [members, setMembers] = useState([]);
  const [ratingStats, setRatingStats] = useState({ averageRating: 0, totalRatings: 0 });

  const [formData, setFormData] = useState({
    companyName: '',
    industry: '',
    employeeCount: '',
    location: '',
    workplaceTag: '',
    description: '',
    website: '',
    contactEmail: '',
    foundedAt: '',
  });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);

  const loadCompanyData = useCallback(async () => {
    try {
      setLoading(true);
      const [compRes, membersRes] = await Promise.all([
        getCompany(),
        getCompanyMembers().catch(() => null),
      ]);

      const c = compRes.data?.data;
      if (c) {
        setSavedData(c);
        setLogoPreview(c.logoUrl || null);
        setFormData({
          companyName: c.companyName || '',
          industry: c.industry || '',
          employeeCount: c.employeeCount || '',
          location: c.location || '',
          workplaceTag: c.workplaceTag || '',
          description: c.description || '',
          website: c.website || '',
          contactEmail: c.contactEmail || '',
          foundedAt: c.foundedAt ? String(c.foundedAt).split('T')[0] : '',
        });

        const ratingsRes = await getCompanyRatings(c.companyId).catch(() => null);
        if (ratingsRes?.data?.success) {
          setRatingStats({
            averageRating: Number(ratingsRes.data.data?.averageRating || 0),
            totalRatings: Number(ratingsRes.data.data?.totalRatings || 0),
          });
        }
      }

      if (membersRes?.data?.success) {
        setMembers(membersRes.data.data || []);
      }
    } catch {
      setFeedback({ type: 'error', text: 'Gagal memuat profil perusahaan.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCompanyData();
  }, [loadCompanyData]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: null }));
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'Ukuran file logo maksimal 2 MB!' });
      return;
    }
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.companyName.trim()) newErrors.companyName = 'Nama perusahaan wajib diisi.';
    if (!formData.description.trim()) newErrors.description = 'Deskripsi wajib diisi.';
    if (!formData.industry.trim()) newErrors.industry = 'Industri wajib diisi.';
    if (!formData.location.trim()) newErrors.location = 'Lokasi wajib diisi.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;
    setSaving(true);
    setFeedback({ type: '', text: '' });

    try {
      const payload = {
        companyName: formData.companyName.trim(),
        industry: formData.industry.trim(),
        location: formData.location.trim(),
        workplaceTag: formData.workplaceTag.trim() || null,
        description: formData.description.trim(),
        website: formData.website.trim() || null,
        contactEmail: formData.contactEmail.trim() || null,
        foundedAt: formData.foundedAt || null,
        employeeCount: formData.employeeCount || null,
      };

      await updateCompany(payload);

      if (logoFile) {
        const fd = new FormData();
        fd.append('logo', logoFile);
        await uploadCompanyLogo(fd);
        setLogoFile(null);
      }

      await loadCompanyData();
      setIsEditing(false);
      setFeedback({ type: 'success', text: 'Profil perusahaan berhasil diperbarui!' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Gagal memperbarui profil perusahaan.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyInvite = () => {
    if (!savedData?.inviteCode) return;
    navigator.clipboard?.writeText(savedData.inviteCode);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader2 size={36} className="animate-spin text-[#1E42AC]" />
      </div>
    );
  }

  if (!savedData) {
    return (
      <div className="p-8 text-center text-gray-500">
        Profil perusahaan belum tersedia.
      </div>
    );
  }

  const foundedYear = savedData.foundedAt
    ? `Est. ${new Date(savedData.foundedAt).getFullYear()}`
    : 'Belum diatur';

  return (
    <div className="w-full flex flex-col min-h-screen pb-10 animate-fade-in font-poppins">
      <div className="w-full max-w-[1000px] mx-auto px-4 md:px-8 pt-8">
        {feedback.text && (
          <div
            className={`mb-5 px-4 py-3 rounded-xl text-sm font-medium ${
              feedback.type === 'success'
                ? 'bg-[#D1FADF] text-[#027A48]'
                : 'bg-[#FEE2E2] text-[#B91C1C]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {isEditing ? (
          <>
            <div className="mb-6">
              <h1 className="text-[24px] font-bold text-[#0B173D]">Edit Profil Perusahaan</h1>
              <p className="text-[14px] text-[#0B173D]/80 mt-1">
                Perbarui informasi perusahaan agar tampil transparan di halaman Job Seeker.
              </p>
            </div>

            <div className="bg-[#EEEDF8] rounded-[24px] border border-black/5 shadow-sm p-6 md:p-8 w-full max-w-[850px] mx-auto mb-8">
              <h3 className="text-[16px] font-bold text-[#0B173D] mb-3">Logo Perusahaan</h3>
              <div className="flex flex-col sm:flex-row gap-6 mb-8">
                <div className="flex-1 bg-white rounded-2xl border-2 border-dashed border-[#B9C4E5] flex flex-col items-center justify-center py-8 relative hover:bg-gray-50 transition-colors">
                  <input
                    type="file"
                    accept="image/png, image/jpeg, image/webp"
                    onChange={handleLogoChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className="w-12 h-12 bg-[#E9EBF8] text-[#6B5BAE] flex items-center justify-center rounded-full mb-3 pointer-events-none">
                    <Upload size={20} />
                  </div>
                  <p className="text-[14px] font-bold text-[#0B173D] pointer-events-none">
                    Klik atau seret logo ke sini
                  </p>
                  <p className="text-[11px] text-gray-400 mt-1 pointer-events-none">PNG/JPG/WEBP — maks 2 MB</p>
                </div>

                <div className="w-[130px] shrink-0 flex flex-col items-center gap-2 self-center">
                  <div className="w-[110px] h-[110px] bg-[#6B5BAE] rounded-2xl flex items-center justify-center text-white text-[38px] font-bold shadow-sm overflow-hidden">
                    {logoPreview ? (
                      <img src={logoPreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      formData.companyName ? formData.companyName.substring(0, 2).toUpperCase() : 'CO'
                    )}
                  </div>
                  <p className="text-[11px] text-gray-400 font-medium">Preview saat ini</p>
                </div>
              </div>

              <h3 className="text-[16px] font-bold text-[#0B173D] mb-4">Informasi Perusahaan</h3>
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-bold text-[#0B173D]">Nama Perusahaan</label>
                  <input
                    type="text"
                    value={formData.companyName}
                    onChange={(e) => handleChange('companyName', e.target.value)}
                    className={`w-full bg-white rounded-xl px-4 py-3 text-[14px] outline-none shadow-sm ${
                      errors.companyName ? 'border border-red-500' : 'border border-black/5'
                    }`}
                  />
                  {errors.companyName && <p className="text-red-500 text-[11px]">{errors.companyName}</p>}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-bold text-[#0B173D]">Industri</label>
                    <input
                      type="text"
                      value={formData.industry}
                      onChange={(e) => handleChange('industry', e.target.value)}
                      className="w-full bg-white rounded-xl px-4 py-3 text-[14px] outline-none border border-black/5 shadow-sm"
                    />
                    {errors.industry && <p className="text-red-500 text-[11px]">{errors.industry}</p>}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-bold text-[#0B173D]">Ukuran Perusahaan</label>
                    <div className="relative">
                      <select
                        value={formData.employeeCount}
                        onChange={(e) => handleChange('employeeCount', e.target.value)}
                        className="w-full bg-white rounded-xl px-4 py-3 text-[14px] outline-none border border-black/5 shadow-sm appearance-none cursor-pointer"
                      >
                        <option value="">Pilih Ukuran</option>
                        <option value="1-10 Karyawan">1-10 Karyawan</option>
                        <option value="11-50 Karyawan">11-50 Karyawan</option>
                        <option value="51-200 Karyawan">51-200 Karyawan</option>
                        <option value="201-500 Karyawan">201-500 Karyawan</option>
                        <option value="500+ Karyawan">500+ Karyawan</option>
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-bold text-[#0B173D]">Lokasi</label>
                    <input
                      type="text"
                      value={formData.location}
                      onChange={(e) => handleChange('location', e.target.value)}
                      className="w-full bg-white rounded-xl px-4 py-3 text-[14px] outline-none border border-black/5 shadow-sm"
                    />
                    {errors.location && <p className="text-red-500 text-[11px]">{errors.location}</p>}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-bold text-[#0B173D]">Tag Budaya Kerja (Workplace Tag)</label>
                    <input
                      type="text"
                      placeholder="cth: Inklusif, Hybrid, Remote-friendly"
                      value={formData.workplaceTag}
                      onChange={(e) => handleChange('workplaceTag', e.target.value)}
                      className="w-full bg-white rounded-xl px-4 py-3 text-[14px] outline-none border border-black/5 shadow-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-bold text-[#0B173D]">Website</label>
                    <input
                      type="url"
                      placeholder="https://perusahaan.com"
                      value={formData.website}
                      onChange={(e) => handleChange('website', e.target.value)}
                      className="w-full bg-white rounded-xl px-4 py-3 text-[14px] outline-none border border-black/5 shadow-sm"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-bold text-[#0B173D]">Email Kontak HR</label>
                    <input
                      type="email"
                      placeholder="hr@perusahaan.com"
                      value={formData.contactEmail}
                      onChange={(e) => handleChange('contactEmail', e.target.value)}
                      className="w-full bg-white rounded-xl px-4 py-3 text-[14px] outline-none border border-black/5 shadow-sm"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-bold text-[#0B173D]">Tanggal Berdiri</label>
                    <input
                      type="date"
                      value={formData.foundedAt}
                      onChange={(e) => handleChange('foundedAt', e.target.value)}
                      className="w-full bg-white rounded-xl px-4 py-3 text-[14px] outline-none border border-black/5 shadow-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-bold text-[#0B173D]">Deskripsi Perusahaan</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => handleChange('description', e.target.value)}
                    className="w-full bg-white rounded-xl px-4 py-3 text-[14px] outline-none border border-black/5 shadow-sm min-h-[110px]"
                  />
                  {errors.description && <p className="text-red-500 text-[11px]">{errors.description}</p>}
                </div>
              </div>
            </div>

            <div className="flex justify-center items-center gap-4">
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setIsEditing(false);
                  setErrors({});
                }}
                className="px-8 py-2.5 rounded-lg text-[14px] font-semibold bg-white text-[#1E42AC] border border-gray-300 hover:bg-gray-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="px-8 py-2.5 rounded-lg text-[14px] font-semibold bg-[#1E42AC] text-white hover:bg-[#153285] shadow-md disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </>
        ) : (
          <div className="bg-[#EEEDF8] rounded-[24px] border border-black/5 shadow-sm relative w-full overflow-hidden">
            {/* Header */}
            <div className="p-6 md:p-8 pb-6 border-b border-black/5">
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                <div className="flex gap-5 items-start">
                  <div className="w-[90px] h-[90px] md:w-[110px] md:h-[110px] bg-[#6B5BAE] rounded-2xl flex items-center justify-center text-white text-[36px] font-bold shrink-0 shadow-sm overflow-hidden">
                    {savedData.logoUrl ? (
                      <img src={savedData.logoUrl} alt="Company Logo" className="w-full h-full object-cover" />
                    ) : (
                      savedData.companyName.substring(0, 2).toUpperCase()
                    )}
                  </div>
                  <div>
                    <h1 className="text-[22px] md:text-[26px] font-bold text-[#0B173D]">
                      {savedData.companyName}
                    </h1>
                    <div className="flex flex-wrap gap-2 mt-3">
                      <span className="px-3.5 py-1 bg-[#D1FADF] text-[#027A48] text-[12px] font-bold rounded-full border border-[#027A48]/20">
                        Terverifikasi
                      </span>
                      {savedData.industry && (
                        <span className="px-3.5 py-1 bg-white text-[#0B173D]/80 text-[12px] font-bold rounded-full border border-black/10">
                          {savedData.industry}
                        </span>
                      )}
                      {savedData.employeeCount && (
                        <span className="px-3.5 py-1 bg-white text-[#0B173D]/80 text-[12px] font-bold rounded-full border border-black/10">
                          {savedData.employeeCount}
                        </span>
                      )}
                      {savedData.location && (
                        <span className="px-3.5 py-1 bg-white text-[#0B173D]/80 text-[12px] font-bold rounded-full border border-black/10">
                          {savedData.location}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="bg-[#1E42AC] text-white px-5 py-2 rounded-full text-[13px] font-semibold hover:bg-[#153285] transition-colors shadow-sm flex items-center gap-2 shrink-0 cursor-pointer"
                >
                  <img src={PencilIcon} alt="Edit" className="w-3.5 h-3.5 brightness-0 invert" />
                  Edit
                </button>
              </div>
            </div>

            {/* Body Grid */}
            <div className="p-6 md:p-8 grid grid-cols-1 lg:grid-cols-[1fr_270px] gap-6">
              <div className="space-y-6">
                <div className="bg-white rounded-[20px] p-6 shadow-sm border border-black/5">
                  <h3 className="text-[13px] font-bold text-gray-400 mb-2">Tentang Perusahaan</h3>
                  <p className="text-[14px] text-[#0B173D] font-medium leading-relaxed whitespace-pre-line mb-6">
                    {savedData.description || 'Belum ada deskripsi perusahaan.'}
                  </p>

                  <h3 className="text-[13px] font-bold text-gray-400 mb-3">Detail Perusahaan</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                    <div>
                      <p className="text-[12px] text-gray-400 mb-1">Website</p>
                      <div className="px-4 py-2 border border-black/10 rounded-xl text-[13px] font-bold text-[#0B173D]/80 flex items-center gap-2 truncate">
                        <Globe size={14} className="text-[#1E42AC] shrink-0" />
                        <span className="truncate">{savedData.website || '-'}</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-[12px] text-gray-400 mb-1">Email Kontak</p>
                      <div className="px-4 py-2 border border-black/10 rounded-xl text-[13px] font-bold text-[#0B173D]/80 flex items-center gap-2 truncate">
                        <Mail size={14} className="text-[#1E42AC] shrink-0" />
                        <span className="truncate">{savedData.contactEmail || '-'}</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-[12px] text-gray-400 mb-1">Tahun Berdiri</p>
                      <div className="px-4 py-2 border border-black/10 rounded-xl text-[13px] font-bold text-[#0B173D]/80">
                        {foundedYear}
                      </div>
                    </div>
                    <div>
                      <p className="text-[12px] text-gray-400 mb-1">Budaya Kerja</p>
                      <div className="px-4 py-2 border border-black/10 rounded-xl text-[13px] font-bold text-[#6B5BAE]">
                        {savedData.workplaceTag || 'Belum diatur'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tim Recruiter & Kode Undangan */}
                <div className="bg-white rounded-[20px] p-6 shadow-sm border border-black/5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <div>
                      <h3 className="text-[15px] font-bold text-[#0B173D] flex items-center gap-2">
                        <Users size={16} className="text-[#1E42AC]" /> Tim Recruiter ({members.length}/3)
                      </h3>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Bagikan kode undangan ke rekan HR untuk bergabung (maks. 3 recruiter per perusahaan).
                      </p>
                    </div>
                    {savedData.inviteCode && (
                      <button
                        type="button"
                        onClick={handleCopyInvite}
                        className="px-3.5 py-2 rounded-xl bg-[#EEF2FF] border border-[#1E42AC]/30 text-[#1E42AC] text-xs font-bold flex items-center gap-2 hover:bg-[#CDD6EE]/60 cursor-pointer shrink-0"
                      >
                        {copiedInvite ? <Check size={14} /> : <Copy size={14} />}
                        {copiedInvite ? 'Tersalin!' : savedData.inviteCode}
                      </button>
                    )}
                  </div>

                  <div className="divide-y divide-gray-100">
                    {members.map((m) => (
                      <div key={m.userId} className="py-2.5 flex justify-between items-center text-sm">
                        <div>
                          <p className="font-semibold text-[#0B173D]">{m.name}</p>
                          <p className="text-xs text-gray-400">{m.email}</p>
                        </div>
                        <span className="text-[11px] text-gray-400">
                          Bergabung {new Date(m.joinedAt).toLocaleDateString('id-ID')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Rating Card */}
              <div className="bg-[#EAE8F4] rounded-[20px] p-6 h-fit flex flex-col items-center justify-center text-center shadow-sm border border-black/5">
                <h3 className="text-[13px] font-bold text-[#0B173D] mb-4">Penilaian Perusahaan</h3>
                {ratingStats.totalRatings > 0 ? (
                  <>
                    <div className="flex items-end justify-center gap-1 mb-2">
                      <span className="text-[40px] font-bold text-[#0B173D] leading-none">
                        {ratingStats.averageRating.toFixed(1)}
                      </span>
                      <span className="text-[18px] text-gray-500 font-bold leading-none pb-1.5">/5</span>
                    </div>
                    <div className="flex gap-1 mb-3">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          size={16}
                          className={s <= Math.round(ratingStats.averageRating) ? 'text-[#FACC15]' : 'text-gray-300'}
                          fill={s <= Math.round(ratingStats.averageRating) ? '#FACC15' : 'none'}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] font-bold text-[#0B173D]/60 mt-1">
                      dari {ratingStats.totalRatings} ulasan anonim
                    </p>
                  </>
                ) : (
                  <p className="text-[13px] italic text-gray-500 mt-2 mb-2">
                    Belum ada penilaian dari pelamar.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
