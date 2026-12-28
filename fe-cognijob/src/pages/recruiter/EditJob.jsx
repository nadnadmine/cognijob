import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getJobDetail, updateJob } from "../../services/jobServices";
import { ChevronDown, Loader2 } from "lucide-react";

export default function EditJob() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [jobData, setJobData] = useState({
    title: "",
    description: "",
    requirements: "",
    location: "",
    category: "Engineering",
    level: "Mid-level",
    employmentType: "Full-time",
    salaryRange: "",
    skills: "",
    benefits: "",
    expiresAt: "",
    status: "draft",
  });

  useEffect(() => {
    const fetchJob = async () => {
      try {
        setLoading(true);
        const response = await getJobDetail(id);
        const j = response.data?.data;
        if (j) {
          setJobData({
            title: j.title || "",
            description: j.description || "",
            requirements: j.requirements || "",
            location: j.location || "",
            category: j.category || "Engineering",
            level: j.level || "Mid-level",
            employmentType: j.employmentType || "Full-time",
            salaryRange: j.salaryRange || "",
            skills: j.skills || "",
            benefits: j.benefits || "",
            expiresAt: j.expiresAt ? new Date(j.expiresAt).toISOString().split("T")[0] : "",
            status: j.status || "draft",
          });
        }
      } catch {
        setErrorMsg("Gagal memuat data lowongan.");
      } finally {
        setLoading(false);
      }
    };
    fetchJob();
  }, [id]);

  const submitUpdate = async (overrideStatus) => {
    setErrorMsg("");
    setSaving(true);
    try {
      const payload = {
        title: jobData.title.trim() || undefined,
        description: jobData.description.trim() || undefined,
        requirements: jobData.requirements.trim() || undefined,
        location: jobData.location.trim() || undefined,
        category: jobData.category.trim() || undefined,
        level: jobData.level || null,
        employmentType: jobData.employmentType,
        salaryRange: jobData.salaryRange.trim() || null,
        skills: jobData.skills.trim() || null,
        benefits: jobData.benefits.trim() || null,
        expiresAt: jobData.expiresAt ? new Date(jobData.expiresAt).toISOString() : null,
        status: overrideStatus || jobData.status,
      };
      await updateJob(id, payload);
      navigate("/recruiter/jobs");
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Gagal memperbarui lowongan.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader2 size={36} className="animate-spin text-[#1E42AC]" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-[1000px] mx-auto">
      <div className="mb-8 max-w-[850px] mx-auto">
        <h1 className="text-[24px] font-bold text-[#0B173D]">Edit Lowongan Pekerjaan</h1>
        <p className="text-[#8A95A5] text-[14px] md:text-[15px]">
          Perbarui informasi lowongan pekerjaan Anda.
        </p>
      </div>

      <div className="bg-[#E9EBF8] rounded-[20px] p-6 md:p-10 max-w-[850px] mx-auto">
        <h2 className="text-[18px] md:text-[20px] font-bold text-[#0B173D] mb-6">
          Informasi Lowongan Pekerjaan
        </h2>

        {errorMsg && (
          <div className="mb-5 bg-[#FEE2E2] text-[#B91C1C] px-4 py-3 rounded-xl text-sm font-medium">
            {errorMsg}
          </div>
        )}

        <div className="space-y-5">
          <div>
            <label className="block text-[14px] font-bold text-[#0B173D] mb-2">Posisi Pekerjaan</label>
            <input
              type="text"
              placeholder="Masukkan posisi pekerjaan"
              value={jobData.title}
              onChange={(e) => setJobData({ ...jobData, title: e.target.value })}
              className="w-full px-4 py-3 rounded-lg border border-white bg-white text-[#0B173D] focus:outline-none focus:ring-2 focus:ring-[#1E42AC]/20 text-sm"
            />
          </div>

          <div>
            <label className="block text-[14px] font-bold text-[#0B173D] mb-2">Deskripsi Pekerjaan</label>
            <textarea
              rows="4"
              value={jobData.description}
              onChange={(e) => setJobData({ ...jobData, description: e.target.value })}
              placeholder="Penjelasan mengenai tanggung jawab, harapan, dan konteks pekerjaan..."
              className="w-full px-4 py-3 rounded-lg border border-white bg-white text-[#0B173D] focus:outline-none focus:ring-2 focus:ring-[#1E42AC]/20 text-sm"
            />
          </div>

          <div>
            <label className="block text-[14px] font-bold text-[#0B173D] mb-2">Kualifikasi / Requirements</label>
            <textarea
              rows="3"
              value={jobData.requirements}
              onChange={(e) => setJobData({ ...jobData, requirements: e.target.value })}
              placeholder="Kualifikasi"
              className="w-full px-4 py-3 rounded-lg border border-white bg-white text-[#0B173D] focus:outline-none focus:ring-2 focus:ring-[#1E42AC]/20 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-[14px] font-bold text-[#0B173D] mb-2">Kategori</label>
              <div className="relative">
                <select
                  value={jobData.category}
                  onChange={(e) => setJobData({ ...jobData, category: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-white bg-white text-[#0B173D] text-sm appearance-none cursor-pointer"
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

            <div>
              <label className="block text-[14px] font-bold text-[#0B173D] mb-2">Level Pengalaman</label>
              <div className="relative">
                <select
                  value={jobData.level}
                  onChange={(e) => setJobData({ ...jobData, level: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-white bg-white text-[#0B173D] text-sm appearance-none cursor-pointer"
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
            <div>
              <label className="block text-[14px] font-bold text-[#0B173D] mb-2">Lokasi</label>
              <input
                type="text"
                value={jobData.location}
                onChange={(e) => setJobData({ ...jobData, location: e.target.value })}
                placeholder="Jakarta"
                className="w-full px-4 py-3 rounded-lg border border-white bg-white text-[#0B173D] text-sm"
              />
            </div>

            <div>
              <label className="block text-[14px] font-bold text-[#0B173D] mb-2">Tipe Pekerjaan</label>
              <div className="relative">
                <select
                  value={jobData.employmentType}
                  onChange={(e) => setJobData({ ...jobData, employmentType: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-white bg-white text-[#0B173D] text-sm appearance-none cursor-pointer"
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
            <div>
              <label className="block text-[14px] font-bold text-[#0B173D] mb-2">Rentang Gaji (Opsional)</label>
              <input
                type="text"
                value={jobData.salaryRange}
                onChange={(e) => setJobData({ ...jobData, salaryRange: e.target.value })}
                placeholder="Rp 15-25 juta/bulan"
                className="w-full px-4 py-3 rounded-lg border border-white bg-white text-[#0B173D] text-sm"
              />
            </div>

            <div>
              <label className="block text-[14px] font-bold text-[#0B173D] mb-2">Batas Waktu Lamaran (Opsional)</label>
              <input
                type="date"
                value={jobData.expiresAt}
                onChange={(e) => setJobData({ ...jobData, expiresAt: e.target.value })}
                className="w-full px-4 py-3 rounded-lg border border-white bg-white text-[#0B173D] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-[14px] font-bold text-[#0B173D] mb-2">Skill Utama (Koma)</label>
            <input
              type="text"
              value={jobData.skills}
              onChange={(e) => setJobData({ ...jobData, skills: e.target.value })}
              placeholder="React, Node.js, PostgreSQL"
              className="w-full px-4 py-3 rounded-lg border border-white bg-white text-[#0B173D] text-sm"
            />
          </div>

          <div>
            <label className="block text-[14px] font-bold text-[#0B173D] mb-2">Benefit Perusahaan (Opsional)</label>
            <textarea
              rows="3"
              value={jobData.benefits}
              onChange={(e) => setJobData({ ...jobData, benefits: e.target.value })}
              placeholder="Asuransi kesehatan, kerja hybrid..."
              className="w-full px-4 py-3 rounded-lg border border-white bg-white text-[#0B173D] text-sm"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-4 mt-8">
        <button
          type="button"
          disabled={saving}
          onClick={() => submitUpdate(jobData.status === "published" ? "closed" : "published")}
          className={`px-8 py-2.5 rounded-lg border font-bold bg-white transition-all duration-300 hover:text-white hover:shadow-lg disabled:opacity-60 cursor-pointer ${
            jobData.status?.toLowerCase() === "published"
              ? "border-red-500 text-red-500 hover:bg-red-500"
              : "border-[#1E42AC] text-[#1E42AC] hover:bg-[#1E42AC]"
          }`}
        >
          {jobData.status?.toLowerCase() === "published" ? "Tutup Lowongan" : "Publikasikan Lowongan"}
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => submitUpdate()}
          className="px-8 py-2.5 rounded-lg bg-[#1E42AC] text-white font-bold hover:bg-[#153285] transition-all shadow-md disabled:opacity-60 cursor-pointer"
        >
          {saving ? "Menyimpan..." : "Simpan Perubahan"}
        </button>
      </div>
    </div>
  );
}
