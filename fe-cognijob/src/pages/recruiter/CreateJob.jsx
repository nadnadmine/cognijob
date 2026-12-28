import React, { useState } from 'react';
import { ChevronDown, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createJob } from '../../services/jobServices';

export default function CreateJob() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    requirements: '',
    employmentType: 'Full-time',
    location: '',
    category: 'Engineering',
    level: 'Mid-level',
    skills: '',
    salaryRange: '',
    benefits: '',
    expiresAt: '',
  });

  const handleCreate = async (status) => {
    setErrorMsg('');
    if (
      status === 'published' &&
      (!formData.title.trim() ||
        !formData.description.trim() ||
        !formData.requirements.trim() ||
        !formData.location.trim() ||
        !formData.category.trim())
    ) {
      setErrorMsg('Untuk publikasi, lengkapi Judul, Deskripsi, Kualifikasi, Kategori, dan Lokasi.');
      return;
    }

    setSubmitting(true);
    try {
      const dataToSend = {
        title: formData.title.trim() || undefined,
        description: formData.description.trim() || undefined,
        requirements: formData.requirements.trim() || undefined,
        employmentType: formData.employmentType,
        location: formData.location.trim() || undefined,
        category: formData.category.trim() || undefined,
        level: formData.level || null,
        skills: formData.skills.trim() || null,
        salaryRange: formData.salaryRange.trim() || null,
        benefits: formData.benefits.trim() || null,
        expiresAt: formData.expiresAt ? new Date(formData.expiresAt).toISOString() : null,
        status,
      };

      await createJob(dataToSend);
      navigate('/recruiter/jobs');
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Gagal membuat lowongan.';
      setErrorMsg(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full flex flex-col min-h-screen pb-10 animate-fade-in">
      <div className="w-full max-w-[1000px] mx-auto px-4 md:px-8 pt-8">
        <div className="max-w-[850px] mx-auto mb-8">
          <h1 className="text-2xl font-bold text-[#0B173D]">Buat Job Baru</h1>
          <p className="text-[14px] md:text-[15px] text-[#0B173D]/80 mt-1">
            Isi detail lowongan. Kamu dapat menyimpannya sebagai draft atau langsung mempublikasikannya.
          </p>
        </div>

        <div className="bg-[#EAECF9] border border-[#EDE8F9] rounded-[20px] p-6 md:p-8 w-full max-w-[850px] mx-auto shadow-sm mb-8">
          <h2 className="text-[18px] md:text-[20px] font-bold text-[#000000] mb-6">
            Informasi Lowongan Pekerjaan
          </h2>

          {errorMsg && (
            <div className="mb-5 bg-[#FEE2E2] border border-[#EF4444]/40 text-[#B91C1C] px-4 py-3 rounded-xl text-sm font-medium">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label className="text-[14px] font-semibold text-[#0B173D]">Posisi Pekerjaan</label>
              <input
                type="text"
                placeholder="Senior Backend Engineer"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full bg-white shadow-sm rounded-lg px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#1E42AC]/30"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[14px] font-semibold text-[#0B173D]">Deskripsi Pekerjaan</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Penjelasan mengenai tanggung jawab, harapan, dan konteks pekerjaan..."
                className="w-full bg-white shadow-sm rounded-lg px-4 py-3 text-[14px] text-[#464555] outline-none focus:ring-2 focus:ring-[#1E42AC]/30 min-h-[120px]"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[14px] font-semibold text-[#0B173D]">Kualifikasi / Requirements</label>
              <textarea
                value={formData.requirements}
                onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                placeholder="Pisahkan tiap poin dengan baris baru atau koma..."
                className="w-full bg-white shadow-sm rounded-lg px-4 py-3 text-[14px] text-[#464555] outline-none focus:ring-2 focus:ring-[#1E42AC]/30 min-h-[100px]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="flex flex-col gap-2">
                <label className="text-[14px] font-semibold text-[#0B173D]">Kategori</label>
                <div className="relative">
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-white shadow-sm rounded-lg px-4 py-3 text-[14px] text-[#464555] outline-none focus:ring-2 focus:ring-[#1E42AC]/30 appearance-none cursor-pointer"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Product">Product</option>
                    <option value="Design">Design</option>
                    <option value="Data">Data</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Operations">Operations</option>
                    <option value="Finance">Finance</option>
                    <option value="Human Resources">Human Resources</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[14px] font-semibold text-[#0B173D]">Level Pengalaman</label>
                <div className="relative">
                  <select
                    value={formData.level}
                    onChange={(e) => setFormData({ ...formData, level: e.target.value })}
                    className="w-full bg-white shadow-sm rounded-lg px-4 py-3 text-[14px] text-[#464555] outline-none focus:ring-2 focus:ring-[#1E42AC]/30 appearance-none cursor-pointer"
                  >
                    <option value="Intern">Intern</option>
                    <option value="Fresh Graduate">Fresh Graduate</option>
                    <option value="Junior">Junior</option>
                    <option value="Mid-level">Mid-level</option>
                    <option value="Senior">Senior</option>
                    <option value="Lead">Lead</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="flex flex-col gap-2">
                <label className="text-[14px] font-semibold text-[#0B173D]">Lokasi</label>
                <input
                  type="text"
                  placeholder="Jakarta / Remote"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full bg-white shadow-sm rounded-lg px-4 py-3 text-[14px] text-[#464555] outline-none focus:ring-2 focus:ring-[#1E42AC]/30"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[14px] font-semibold text-[#0B173D]">Tipe Pekerjaan</label>
                <div className="relative">
                  <select
                    value={formData.employmentType}
                    onChange={(e) => setFormData({ ...formData, employmentType: e.target.value })}
                    className="w-full bg-white shadow-sm rounded-lg px-4 py-3 text-[14px] text-[#464555] outline-none focus:ring-2 focus:ring-[#1E42AC]/30 appearance-none cursor-pointer"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Internship">Internship</option>
                    <option value="Contract">Contract</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="flex flex-col gap-2">
                <label className="text-[14px] font-semibold text-[#0B173D]">Rentang Gaji (Opsional)</label>
                <input
                  type="text"
                  placeholder="Rp 15-25 juta/bulan"
                  value={formData.salaryRange}
                  onChange={(e) => setFormData({ ...formData, salaryRange: e.target.value })}
                  className="w-full bg-white shadow-sm rounded-lg px-4 py-3 text-[14px] text-[#464555] outline-none focus:ring-2 focus:ring-[#1E42AC]/30"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[14px] font-semibold text-[#0B173D]">Batas Waktu Lamaran (Opsional)</label>
                <input
                  type="date"
                  value={formData.expiresAt}
                  onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                  className="w-full bg-white shadow-sm rounded-lg px-4 py-3 text-[14px] text-[#464555] outline-none focus:ring-2 focus:ring-[#1E42AC]/30"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[14px] font-semibold text-[#0B173D]">Skill Utama (Pisahkan dengan koma)</label>
              <input
                type="text"
                placeholder="React, TypeScript, PostgreSQL, REST API"
                value={formData.skills}
                onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                className="w-full bg-white shadow-sm rounded-lg px-4 py-3 text-[14px] text-[#464555] outline-none focus:ring-2 focus:ring-[#1E42AC]/30"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[14px] font-semibold text-[#0B173D]">Benefit Perusahaan (Opsional)</label>
              <textarea
                value={formData.benefits}
                onChange={(e) => setFormData({ ...formData, benefits: e.target.value })}
                placeholder="Asuransi kesehatan, jam kerja fleksibel, tunjangan laptop..."
                className="w-full bg-white shadow-sm rounded-lg px-4 py-3 text-[14px] text-[#464555] outline-none focus:ring-2 focus:ring-[#1E42AC]/30 min-h-[85px]"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-center items-center gap-4 max-w-[850px] mx-auto">
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleCreate('published')}
            className="px-6 py-2.5 rounded-xl bg-[#1E42AC] text-white font-semibold hover:bg-[#153285] transition-all flex items-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {submitting && <Loader2 size={16} className="animate-spin" />}
            Publikasikan Lowongan
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleCreate('draft')}
            className="px-6 py-2.5 rounded-xl border border-gray-300 bg-white font-semibold hover:bg-gray-50 transition-all disabled:opacity-60 cursor-pointer"
          >
            Simpan Sebagai Draft
          </button>
        </div>
      </div>
    </div>
  );
}
