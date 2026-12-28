import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { Paperclip, Plus, Trash2, X, CheckCircle, AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import { applyJob } from '../../services/jobseekerServices';
import { getPublicJobDetail } from '../../services/jobServices';
import { fetchUserProfile, uploadUserCV, updateUserProfile } from '../../services/userServices';

const safeParse = (data) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  try {
    return JSON.parse(data);
  } catch {
    if (typeof data === 'string') return data.split(',').map((s) => s.trim()).filter(Boolean);
    return [];
  }
};

const LamarJob = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [loadingInit, setLoadingInit] = useState(true);
  const [jobInfo, setJobInfo] = useState({
    title: location.state?.jobTitle || '',
    location: location.state?.location || '',
    type: location.state?.jobType || '',
    salary: location.state?.salary || '',
    companyName: location.state?.companyName || '',
  });
  const [profileInfo, setProfileInfo] = useState(null);

  const [cvOption, setCvOption] = useState('profil');
  const [showBatalModal, setShowBatalModal] = useState(false);
  const [showSuksesModal, setShowSuksesModal] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [lokasi, setLokasi] = useState('');
  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState('');
  const [pengalamanList, setPengalamanList] = useState([]);

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoadingInit(true);
        const [profileRes, jobRes] = await Promise.all([
          fetchUserProfile().catch(() => null),
          !location.state?.jobTitle ? getPublicJobDetail(id).catch(() => null) : Promise.resolve(null),
        ]);

        if (profileRes?.data?.success) {
          const userData = profileRes.data.data;
          const prof = userData.profile || {};
          setProfileInfo({
            cvUrl: prof.cvUrl || null,
            cvFileName: prof.cvFileName || 'CV Profil',
            profileCompleteness: prof.profileCompleteness || 0,
          });
          setLokasi(userData.location || '');
          setSkills(safeParse(prof.skills));
          const exps = safeParse(prof.workExperience);
          if (exps.length > 0) {
            setPengalamanList(
              exps.map((e, idx) => ({
                id: idx + 1,
                position: e.position || e.namaPosit || '',
                company: e.company || e.perusahaan || '',
                type: e.type || e.tipeKerja || '',
                period: e.period || e.periode || '',
                description: e.description || '',
              }))
            );
          }
          if (!prof.cvUrl) {
            setCvOption('baru');
          }
        }

        if (jobRes?.data?.success) {
          const j = jobRes.data.data;
          setJobInfo({
            title: j.title || 'Posisi Pekerjaan',
            location: j.location || 'Lokasi tidak spesifik',
            type: j.employmentType || 'Full-time',
            salary: j.salaryRange || 'Gaji dirahasiakan',
            companyName: j.companyName || '',
          });
        }
      } finally {
        setLoadingInit(false);
      }
    };
    loadInitialData();
  }, [id, location.state?.jobTitle]);

  const handleAddSkill = () => {
    const val = skillInput.trim();
    if (val && !skills.includes(val)) {
      setSkills([...skills, val]);
      setSkillInput('');
    }
  };

  const handleRemoveSkill = (skill) => {
    setSkills(skills.filter((s) => s !== skill));
  };

  const handleAddPengalaman = () => {
    setPengalamanList([
      ...pengalamanList,
      { id: Date.now(), position: '', company: '', type: '', period: '', description: '' },
    ]);
  };

  const handleRemovePengalaman = (expId) => {
    setPengalamanList(pengalamanList.filter((p) => p.id !== expId));
  };

  const handlePengalamanChange = (expId, field, value) => {
    setPengalamanList(pengalamanList.map((p) => (p.id === expId ? { ...p, [field]: value } : p)));
  };

  const handleFileUpload = (file) => {
    setErrorMsg('');
    if (file && file.type === 'application/pdf' && file.size <= 5 * 1024 * 1024) {
      setUploadedFile(file);
    } else {
      setErrorMsg('Mohon unggah file berformat PDF dengan ukuran maksimal 5 MB.');
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileUpload(e.dataTransfer.files[0]);
  };

  const handleKirimLamaran = async () => {
    setErrorMsg('');

    if (cvOption === 'profil' && !profileInfo?.cvUrl) {
      setErrorMsg('Kamu belum memiliki CV di profil. Pilih "Upload CV baru" untuk mengunggah CV.');
      return;
    }

    if (cvOption === 'baru' && !uploadedFile) {
      setErrorMsg('Mohon unggah file CV (PDF maks 5 MB) terlebih dahulu.');
      return;
    }

    setIsSubmitting(true);
    try {
      let finalCvUrl = profileInfo?.cvUrl;

      if (cvOption === 'baru' && uploadedFile) {
        const cvFormData = new FormData();
        cvFormData.append('cv', uploadedFile);
        const uploadRes = await uploadUserCV(cvFormData);
        finalCvUrl = uploadRes.data?.data?.cvUrl;

        if (!finalCvUrl) {
          throw new Error('Gagal mendapatkan URL CV setelah unggah.');
        }

        // Sinkronkan pembaruan skill/pengalaman ke profil agar recruiter dapat melihat kompetensi terbaru
        const validExperiences = pengalamanList
          .filter((p) => p.position.trim() || p.company.trim())
          .map(({ position, company, type, period, description }) => ({
            position,
            company,
            type,
            period,
            description,
          }));

        await updateUserProfile({
          ...(lokasi.trim() ? { location: lokasi.trim() } : {}),
          ...(skills.length > 0 ? { skills: JSON.stringify(skills) } : {}),
          ...(validExperiences.length > 0 ? { workExperience: JSON.stringify(validExperiences) } : {}),
        });
      }

      await applyJob({
        jobId: id,
        cvUrl: finalCvUrl,
        isAnonymous: true,
      });

      setShowSuksesModal(true);
    } catch (error) {
      const msg = error?.response?.data?.message || error.message || 'Gagal mengirim lamaran. Silakan coba lagi.';
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadingInit) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#FBFAFF]">
        <Loader2 className="animate-spin text-[#1E42AC]" size={36} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBFAFF] font-poppins">
      <div className="max-w-[700px] mx-auto px-4 py-8">
        <h1 className="text-[24px] md:text-[28px] font-bold text-black mb-1">Lamar Pekerjaan</h1>
        <p className="text-gray-500 mb-8 text-[14px] md:text-[15px]">
          Ajukan lamaranmu secara anonim dengan profil kompetensi dan CV terbaikmu.
        </p>

        {/* Card Info Pekerjaan */}
        <div className="bg-white border border-[#0B173D] rounded-[20px] px-6 py-5 mb-5 flex items-center gap-5 shadow-sm">
          <div className="w-[60px] h-[60px] bg-[#112664] rounded-[10px] flex items-center justify-center text-white font-bold text-[18px] shrink-0 uppercase">
            {(jobInfo.companyName || jobInfo.title || 'JOB').substring(0, 2)}
          </div>
          <div>
            <h2 className="text-[18px] md:text-[20px] font-bold text-black leading-tight">
              {jobInfo.title || 'Posisi Pekerjaan'}
            </h2>
            <p className="text-[#B4B2A9] text-[14px] font-semibold mt-0.5">
              {jobInfo.location || 'Lokasi'} • {jobInfo.type || 'Full-time'}
            </p>
            <p className="text-[#B4B2A9] text-[13px] font-semibold">
              {jobInfo.salary || 'Gaji dirahasiakan'}
            </p>
          </div>
        </div>

        {/* Banner Lamaran Anonim */}
        <div className="bg-[#EEF2FF] border border-[#1E42AC] rounded-[20px] px-6 py-4 mb-5">
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck size={18} className="text-[#1E42AC]" />
            <p className="text-[#1E42AC] font-bold text-[15px]">Lamaran Anonim Aktif</p>
          </div>
          <p className="text-[#1E42AC] text-[13px] font-medium leading-snug">
            Nama, foto, gender, email, dan nomor WhatsApp disembunyikan pada tahap awal seleksi.
            Disarankan mengunggah CV versi anonim tanpa data pribadi agar penilaian 100% objektif.
          </p>
        </div>

        {/* Form Container */}
        <div className="bg-white border border-[#1E42AC] rounded-[20px] shadow-md overflow-hidden">
          <div className="px-6 md:px-8 pt-7 pb-5">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-[20px] font-bold text-[#1E42AC]">Kirim Lamaran</h3>
              <span className="text-gray-500 text-[13px]">
                Kelengkapan Profil: <strong className="text-[#1E42AC]">{profileInfo?.profileCompleteness ?? 0}%</strong>
              </span>
            </div>

            <p className="text-[#B4B2A9] font-semibold text-[14px] mb-4 tracking-wider uppercase">
              CV / PROFIL
            </p>

            {/* Radio Buttons */}
            <div className="space-y-3 mb-2">
              <button
                type="button"
                onClick={() => setCvOption('profil')}
                className={`w-full text-left flex items-center justify-between gap-3 px-5 py-4 border rounded-[20px] cursor-pointer transition-all ${
                  cvOption === 'profil'
                    ? 'border-[#1E42AC] bg-[#CDD6EE]/60'
                    : 'border-[#CDD6EE] bg-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-[22px] h-[22px] rounded-full border-2 flex items-center justify-center shrink-0 ${
                      cvOption === 'profil' ? 'border-[#1E42AC] bg-[#1E42AC]' : 'border-[#1E42AC] bg-white'
                    }`}
                  >
                    {cvOption === 'profil' && (
                      <svg width="12" height="9" viewBox="0 0 12 9" fill="none">
                        <path d="M1 4L4.5 7.5L11 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                  <div>
                    <span className="text-[#09090B] font-semibold text-[15px] block">
                      Gunakan CV dari profil saya
                    </span>
                    <span className="text-[12px] text-gray-500">
                      {profileInfo?.cvUrl ? profileInfo.cvFileName : 'Belum ada CV di profil kamu'}
                    </span>
                  </div>
                </div>
                {profileInfo?.cvUrl && <Paperclip size={16} className="text-[#1E42AC] shrink-0" />}
              </button>

              <button
                type="button"
                onClick={() => setCvOption('baru')}
                className={`w-full text-left flex items-center gap-3 px-5 py-4 border rounded-[20px] cursor-pointer transition-all ${
                  cvOption === 'baru'
                    ? 'border-[#1E42AC] bg-[#CDD6EE]/60'
                    : 'border-[#CDD6EE] bg-white'
                }`}
              >
                <div
                  className={`w-[22px] h-[22px] rounded-full border-2 flex items-center justify-center shrink-0 ${
                    cvOption === 'baru' ? 'border-[#1E42AC] bg-[#1E42AC]' : 'border-[#1E42AC] bg-white'
                  }`}
                >
                  {cvOption === 'baru' && (
                    <svg width="12" height="9" viewBox="0 0 12 9" fill="none">
                      <path d="M1 4L4.5 7.5L11 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
                <span className="text-[#09090B] font-semibold text-[15px]">Upload CV baru (PDF)</span>
              </button>
            </div>
          </div>

          <div className="px-6 md:px-8 pb-6">
            {cvOption === 'baru' && (
              <div className="space-y-6">
                <div
                  className={`border-2 border-dashed rounded-[20px] p-8 flex flex-col items-center justify-center transition-all cursor-pointer ${
                    isDragging ? 'border-[#1E42AC] bg-[#EEF2FF]' : 'border-gray-300 bg-[rgba(217,217,217,0.2)]'
                  }`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => document.getElementById('cv-file-input').click()}
                >
                  <input
                    id="cv-file-input"
                    type="file"
                    accept="application/pdf,.pdf"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e.target.files[0])}
                  />
                  <Paperclip size={28} className="mb-2 text-gray-400" />
                  {uploadedFile ? (
                    <p className="text-[13px] font-semibold text-[#1E42AC]">{uploadedFile.name}</p>
                  ) : (
                    <>
                      <p className="text-[13px] font-semibold text-[#09090B]">
                        Klik atau drag file CV (PDF) ke sini
                      </p>
                      <p className="text-[12px] text-gray-500">PDF maks 5 MB (akan diperbarui ke profil)</p>
                    </>
                  )}
                </div>

                <div className="bg-[#F6EFCF] border border-[#AC7F1E] rounded-[20px] px-5 py-3">
                  <p className="text-[#AC7F1E] font-semibold text-[13px] leading-snug">
                    Perbarui skill dan pengalaman di bawah jika diperlukan — data ini ikut tersimpan ke profil kompetensimu.
                  </p>
                </div>

                <section>
                  <h4 className="font-bold text-[#09090B] text-[15px] mb-2">Lokasi Domisili</h4>
                  <input
                    type="text"
                    placeholder="Jakarta, Indonesia"
                    value={lokasi}
                    onChange={(e) => setLokasi(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-[10px] text-[14px] text-[#464555] outline-none focus:border-[#1E42AC]"
                  />
                </section>

                <section>
                  <h4 className="font-bold text-[#09090B] text-[15px] mb-2">Skill Utama</h4>
                  <div className="flex gap-3 mb-3">
                    <input
                      type="text"
                      placeholder="Contoh: Python"
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSkill();
                        }
                      }}
                      className="flex-1 px-4 py-2.5 bg-white border border-gray-200 rounded-[10px] text-[14px] text-[#464555] outline-none focus:border-[#1E42AC]"
                    />
                    <button
                      type="button"
                      onClick={handleAddSkill}
                      className="flex items-center gap-1.5 px-4 py-2 border border-[#1E42AC] bg-white text-[#1E42AC] font-semibold text-[13px] rounded-[10px] hover:bg-[#EEF2FF] transition-colors cursor-pointer"
                    >
                      <Plus size={15} /> Tambah
                    </button>
                  </div>
                  {skills.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {skills.map((skill) => (
                        <span
                          key={skill}
                          className="flex items-center gap-1.5 bg-[#CDD6EE] border border-[#1E42AC] text-[#1E42AC] px-3 py-1 rounded-[10px] text-[12px] font-semibold"
                        >
                          {skill}
                          <button
                            type="button"
                            onClick={() => handleRemoveSkill(skill)}
                            className="hover:text-red-500 cursor-pointer"
                          >
                            <X size={11} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </section>

                <section>
                  <h4 className="font-bold text-[#09090B] text-[15px] mb-3">Pengalaman Kerja</h4>
                  <div className="space-y-4">
                    {pengalamanList.map((exp, index) => (
                      <div key={exp.id} className="border border-[#1E42AC]/40 rounded-[12px] p-4 bg-[#FBFAFF]">
                        <div className="flex justify-between items-center mb-3">
                          <p className="font-bold text-black text-[14px]">Pengalaman {index + 1}</p>
                          <button
                            type="button"
                            onClick={() => handleRemovePengalaman(exp.id)}
                            className="text-red-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                          <input
                            type="text"
                            placeholder="Nama Posisi"
                            value={exp.position}
                            onChange={(e) => handlePengalamanChange(exp.id, 'position', e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-[10px] text-[13px] outline-none"
                          />
                          <input
                            type="text"
                            placeholder="Perusahaan"
                            value={exp.company}
                            onChange={(e) => handlePengalamanChange(exp.id, 'company', e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-[10px] text-[13px] outline-none"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            placeholder="Tipe Kerja (Full-time)"
                            value={exp.type}
                            onChange={(e) => handlePengalamanChange(exp.id, 'type', e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-[10px] text-[13px] outline-none"
                          />
                          <input
                            type="text"
                            placeholder="Periode (Jan 2023 - Jan 2025)"
                            value={exp.period}
                            onChange={(e) => handlePengalamanChange(exp.id, 'period', e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-[10px] text-[13px] outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleAddPengalaman}
                    className="flex items-center gap-1.5 mt-3 border border-[#1E42AC] bg-white text-[#1E42AC] font-semibold text-[13px] rounded-[10px] px-4 py-2 hover:bg-[#EEF2FF] cursor-pointer"
                  >
                    <Plus size={15} /> Tambah Pengalaman
                  </button>
                </section>
              </div>
            )}

            {errorMsg && (
              <div className="mt-4 bg-[#FEE2E2] border border-[#EF4444]/40 text-[#B91C1C] text-[13px] font-medium px-4 py-3 rounded-xl">
                {errorMsg}
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="px-6 md:px-8 py-5 border-t border-gray-100 flex gap-4 bg-white">
            <button
              type="button"
              onClick={() => setShowBatalModal(true)}
              disabled={isSubmitting}
              className="flex-1 py-3 border border-[#1E42AC] text-black font-semibold rounded-[10px] text-[15px] hover:bg-gray-50 transition-colors disabled:opacity-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleKirimLamaran}
              disabled={isSubmitting}
              className="flex-1 py-3 flex justify-center items-center gap-2 bg-[#1E42AC] text-white font-semibold rounded-[10px] text-[15px] shadow-[0px_4px_4px_rgba(0,0,0,0.25)] hover:bg-[#153285] transition-colors disabled:opacity-80 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> Mengirim...
                </>
              ) : (
                'Kirim Lamaran'
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Modal Batalkan */}
      {showBatalModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-[20px] shadow-2xl w-full max-w-[420px] p-8 flex flex-col items-center text-center">
            <div className="w-[70px] h-[70px] rounded-full bg-red-100 flex items-center justify-center mb-5">
              <AlertCircle className="text-red-600" size={38} />
            </div>
            <h2 className="text-[20px] font-bold text-red-600 mb-2">Batalkan Lamaran?</h2>
            <p className="text-gray-500 text-[14px] mb-8">Data yang belum dikirim akan hilang.</p>
            <div className="flex gap-4 w-full">
              <button
                type="button"
                onClick={() => setShowBatalModal(false)}
                className="flex-1 py-3 border border-[#1E42AC] text-black font-semibold rounded-[10px] text-[14px] hover:bg-gray-50 cursor-pointer"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowBatalModal(false);
                  navigate(-1);
                }}
                className="flex-1 py-3 bg-red-600 text-white font-semibold rounded-[10px] text-[14px] hover:bg-red-700 cursor-pointer"
              >
                Batalkan Lamaran
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Sukses */}
      {showSuksesModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-[20px] shadow-2xl w-full max-w-[420px] p-8 relative">
            <button
              type="button"
              onClick={() => {
                setShowSuksesModal(false);
                navigate('/jobseeker/applicant-status');
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X size={20} />
            </button>
            <div className="flex flex-col items-center text-center">
              <div className="w-[70px] h-[70px] rounded-full bg-green-100 flex items-center justify-center mb-5">
                <CheckCircle className="text-green-600" size={40} />
              </div>
              <h2 className="text-[20px] font-bold text-green-600 mb-3">
                Lamaranmu Berhasil Terkirim!
              </h2>
              <p className="text-gray-600 text-[14px] text-justify leading-relaxed mb-5">
                Lamaranmu dikirim secara anonim. Rekruter akan menilaimu berdasarkan kemampuanmu. Pantau statusnya di halaman Applicant Status.
              </p>
              <button
                type="button"
                onClick={() => {
                  setShowSuksesModal(false);
                  navigate('/jobseeker/applicant-status');
                }}
                className="w-full py-2.5 bg-[#1E42AC] text-white rounded-xl font-semibold text-sm hover:bg-[#153285] cursor-pointer"
              >
                Pantau Status Lamaran
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LamarJob;
