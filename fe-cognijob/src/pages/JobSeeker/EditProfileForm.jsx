import { useState, useRef } from "react";
import { Trash2, Plus, Paperclip, X, CheckCircle, AlertCircle } from "lucide-react";

function SectionCard({ title, children }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
      <h3 className="text-sm font-bold text-[#1E42AC] mb-4">{title}</h3>
      {children}
    </div>
  );
}

function InputField({ label, placeholder, value, onChange, type = "text", disabled = false }) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-xs font-medium text-gray-500">{label}</label>}
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:border-[#1E42AC] transition-colors disabled:bg-gray-50 disabled:text-gray-400"
      />
    </div>
  );
}

function TextAreaField({ label, placeholder, value, onChange }) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-xs font-medium text-gray-500">{label}</label>}
      <textarea
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:border-[#1E42AC] transition-colors resize-none"
      />
    </div>
  );
}

function Chip({ label, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eef0f8] text-[#0B173D] text-xs font-medium">
      {label}
      <button type="button" onClick={onRemove} className="hover:text-red-500 transition-colors cursor-pointer">
        <X size={11} />
      </button>
    </span>
  );
}

function SuccessModal({ onClose }) {
  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-xl text-center relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 cursor-pointer"
        >
          <X size={18} />
        </button>
        <div className="flex justify-center mb-4">
          <CheckCircle size={56} className="text-green-500" strokeWidth={1.5} />
        </div>
        <h2 className="text-lg font-bold text-[#0B173D] mb-2">Profil Berhasil Diperbarui!</h2>
        <p className="text-sm text-gray-500 mb-5">
          Perubahanmu berhasil disimpan dan kelengkapan profilmu sudah diperbarui.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 bg-[#1E42AC] text-white rounded-xl text-sm font-semibold hover:bg-[#153285] cursor-pointer"
        >
          Lihat Profil
        </button>
      </div>
    </div>
  );
}

function CancelModal({ onBack, onConfirm }) {
  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-xl text-center">
        <div className="flex justify-center mb-4">
          <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center">
            <AlertCircle size={32} className="text-red-500" strokeWidth={1.5} />
          </div>
        </div>
        <h2 className="text-lg font-bold text-red-500 mb-2">Batalkan Perubahan?</h2>
        <p className="text-sm text-gray-600 mb-6">Perubahan yang belum disimpan akan hilang.</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex-1 border border-gray-200 text-gray-600 text-sm font-semibold py-2.5 rounded-xl hover:bg-gray-50 cursor-pointer"
          >
            Kembali
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold py-2.5 rounded-xl cursor-pointer"
          >
            Batalkan
          </button>
        </div>
      </div>
    </div>
  );
}

export default function EditProfileForm({
  initialData,
  saving,
  saveError,
  showSuccess,
  showCancelModal,
  onSave,
  onBatal,
  onSuccessClose,
  onCancelConfirm,
  onCancelBack,
}) {
  const [fullName, setFullName] = useState(() => initialData?.fullName || "");
  const [location, setLocation] = useState(() => initialData?.location || "");
  const [whatsappNumber, setWhatsappNumber] = useState(() => initialData?.whatsappNumber || "");
  const [portfolioLink, setPortfolioLink] = useState(() => initialData?.portfolioLink || "");
  const [email, setEmail] = useState(() => initialData?.email || "");
  const [photoPreview, setPhotoPreview] = useState(() => initialData?.photoUrl || null);
  const [photoFile, setPhotoFile] = useState(null);
  const photoInputRef = useRef(null);

  const [skills, setSkills] = useState(() => initialData?.skills || []);
  const [skillInput, setSkillInput] = useState("");

  const [interests, setInterests] = useState(() => initialData?.interests || []);
  const [interestInput, setInterestInput] = useState("");

  const [achievements, setAchievements] = useState(() =>
    (initialData?.achievements || []).map((a, idx) => ({ ...a, _id: a.id || idx + 1 }))
  );
  const [volunteering, setVolunteering] = useState(() =>
    (initialData?.volunteering || []).map((v, idx) => ({
      ...v,
      organization: v.organization || v.name || "",
      _id: v.id || idx + 100,
    }))
  );
  const [workExperiences, setWorkExperiences] = useState(() =>
    (initialData?.workExperiences || []).map((w, idx) => ({ ...w, _id: w.id || idx + 200 }))
  );

  const [cvFile, setCvFile] = useState(null);
  const [cvFileName, setCvFileName] = useState(() => initialData?.cvFileName || "");
  const [cvUploadedAt, setCvUploadedAt] = useState(() => initialData?.cvUploadedAt || "");
  const [cvDragging, setCvDragging] = useState(false);
  const cvInputRef = useRef(null);

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const addSkill = () => {
    const val = skillInput.trim();
    if (!val || skills.includes(val)) return;
    setSkills([...skills, val]);
    setSkillInput("");
  };
  const removeSkill = (skill) => setSkills(skills.filter((s) => s !== skill));

  const addInterest = () => {
    const val = interestInput.trim();
    if (!val || interests.includes(val)) return;
    setInterests([...interests, val]);
    setInterestInput("");
  };
  const removeInterest = (item) => setInterests(interests.filter((i) => i !== item));

  const addAchievement = () =>
    setAchievements([...achievements, { _id: Date.now(), title: "", year: "", organizer: "" }]);
  const removeAchievement = (_id) => setAchievements(achievements.filter((a) => a._id !== _id));
  const updateAchievement = (_id, field, value) =>
    setAchievements(achievements.map((a) => (a._id === _id ? { ...a, [field]: value } : a)));

  const addVolunteering = () =>
    setVolunteering([...volunteering, { _id: Date.now(), organization: "", role: "", description: "" }]);
  const removeVolunteering = (_id) => setVolunteering(volunteering.filter((v) => v._id !== _id));
  const updateVolunteering = (_id, field, value) =>
    setVolunteering(volunteering.map((v) => (v._id === _id ? { ...v, [field]: value } : v)));

  const addWorkExperience = () =>
    setWorkExperiences([
      ...workExperiences,
      { _id: Date.now(), position: "", company: "", type: "", period: "", description: "" },
    ]);
  const removeWorkExperience = (_id) =>
    setWorkExperiences(workExperiences.filter((w) => w._id !== _id));
  const updateWorkExperience = (_id, field, value) =>
    setWorkExperiences(workExperiences.map((w) => (w._id === _id ? { ...w, [field]: value } : w)));

  const handleCvFile = (file) => {
    if (!file || file.type !== "application/pdf") return;
    setCvFile(file);
    setCvFileName(file.name);
    setCvUploadedAt(
      `Diunggah ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`
    );
  };
  const handleCvDrop = (e) => {
    e.preventDefault();
    setCvDragging(false);
    handleCvFile(e.dataTransfer.files[0]);
  };
  const removeCV = () => {
    setCvFile(null);
    setCvFileName("");
    setCvUploadedAt("");
  };

  const handleSubmit = () => {
    onSave({
      fullName,
      location,
      whatsappNumber,
      portfolioLink,
      email,
      photoFile,
      skills,
      interests,
      workExperiences,
      achievements,
      volunteering,
      cvFile,
      cvFileName,
    });
  };

  const initials =
    fullName
      .split(" ")
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "JS";

  return (
    <>
      {showSuccess && <SuccessModal onClose={onSuccessClose} />}
      {showCancelModal && <CancelModal onBack={onCancelBack} onConfirm={onCancelConfirm} />}

      <div className="p-4 md:p-8 max-w-5xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#0B173D]">Edit Profile</h1>
          <p className="text-sm text-gray-500 mt-1">
            Perbarui informasi profilmu agar rekruter mendapat data kompetensi yang akurat.
          </p>
        </div>

        {saveError && (
          <div className="mb-5 bg-[#FEE2E2] border border-[#EF4444]/40 text-[#B91C1C] px-4 py-3 rounded-xl text-sm font-medium">
            {saveError}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* KIRI */}
          <div className="flex flex-col gap-4">
            <SectionCard title="Data Diri">
              <div className="flex items-center gap-4 mb-5">
                <div className="w-14 h-14 rounded-full bg-[#0B173D] flex items-center justify-center text-white font-bold text-lg overflow-hidden shrink-0">
                  {photoPreview ? (
                    <img src={photoPreview} alt="foto" className="w-full h-full object-cover" />
                  ) : (
                    initials
                  )}
                </div>
                <div>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handlePhotoChange}
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="border border-gray-300 text-gray-600 text-xs font-medium px-4 py-1.5 rounded-lg hover:bg-gray-50 cursor-pointer"
                  >
                    {photoPreview ? "Ganti foto" : "Input Foto"}
                  </button>
                  <p className="text-[10px] text-gray-400 mt-1">JPG/PNG/WEBP maks 2 MB (disembunyikan saat screening anonim)</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InputField label="Nama Lengkap" placeholder="Nama Lengkap" value={fullName} onChange={setFullName} />
                <InputField label="Lokasi" placeholder="Kota, Provinsi" value={location} onChange={setLocation} />
                <InputField label="Nomor WhatsApp" placeholder="081234567890" value={whatsappNumber} onChange={setWhatsappNumber} />
                <InputField label="Email (Terdaftar)" placeholder="email@domain.com" value={email} onChange={setEmail} type="email" disabled />
                <div className="sm:col-span-2">
                  <InputField
                    label="Tautan Portfolio (Opsional)"
                    placeholder="https://github.com/username atau https://portfolio.com"
                    value={portfolioLink}
                    onChange={setPortfolioLink}
                    type="url"
                  />
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Skill Utama">
              <label className="text-xs font-medium text-gray-500 block mb-1.5">Tambah Skill</label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  placeholder="Contoh: Python"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
                  className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm placeholder-gray-300 focus:outline-none focus:border-[#1E42AC]"
                />
                <button
                  type="button"
                  onClick={addSkill}
                  className="flex items-center gap-1 border border-[#1E42AC] text-[#1E42AC] text-xs font-semibold px-3 py-2 rounded-lg hover:bg-[#eef0f8] whitespace-nowrap cursor-pointer"
                >
                  <Plus size={13} /> Tambah
                </button>
              </div>
              {skills.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <Chip key={skill} label={skill} onRemove={() => removeSkill(skill)} />
                  ))}
                </div>
              )}
            </SectionCard>

            <SectionCard title="Bidang Minat">
              <label className="text-xs font-medium text-gray-500 block mb-1.5">Tambah Bidang Minat</label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  placeholder="Contoh: Machine Learning"
                  value={interestInput}
                  onChange={(e) => setInterestInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addInterest())}
                  className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm placeholder-gray-300 focus:outline-none focus:border-[#1E42AC]"
                />
                <button
                  type="button"
                  onClick={addInterest}
                  className="flex items-center gap-1 border border-[#1E42AC] text-[#1E42AC] text-xs font-semibold px-3 py-2 rounded-lg hover:bg-[#eef0f8] whitespace-nowrap cursor-pointer"
                >
                  <Plus size={13} /> Tambah
                </button>
              </div>
              {interests.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {interests.map((item) => (
                    <Chip key={item} label={item} onRemove={() => removeInterest(item)} />
                  ))}
                </div>
              )}
            </SectionCard>

            <SectionCard title="Prestasi & Penghargaan">
              <div className="flex flex-col gap-4">
                {achievements.map((ach, i) => (
                  <div key={ach._id} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-gray-600">Prestasi {i + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeAchievement(ach._id)}
                        className="text-gray-400 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_100px] gap-2">
                      <InputField placeholder="Prestasi" value={ach.title} onChange={(v) => updateAchievement(ach._id, "title", v)} />
                      <InputField placeholder="Tahun" value={ach.year} onChange={(v) => updateAchievement(ach._id, "year", v)} />
                    </div>
                    <InputField placeholder="Institusi/Penyelenggara" value={ach.organizer} onChange={(v) => updateAchievement(ach._id, "organizer", v)} />
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={addAchievement}
                className="mt-4 flex items-center gap-1 text-[#1E42AC] text-xs font-semibold hover:underline cursor-pointer"
              >
                <Plus size={13} /> Tambah Prestasi
              </button>
            </SectionCard>
          </div>

          {/* KANAN */}
          <div className="flex flex-col gap-4">
            <SectionCard title="Volunteering & Organisasi">
              <div className="flex flex-col gap-4">
                {volunteering.map((vol, i) => (
                  <div key={vol._id} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-gray-600">Volunteering {i + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeVolunteering(vol._id)}
                        className="text-gray-400 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <InputField
                        placeholder="Nama Organisasi / Kegiatan"
                        value={vol.organization}
                        onChange={(v) => updateVolunteering(vol._id, "organization", v)}
                      />
                      <InputField
                        placeholder="Peran"
                        value={vol.role}
                        onChange={(v) => updateVolunteering(vol._id, "role", v)}
                      />
                    </div>
                    <TextAreaField
                      placeholder="Deskripsi kegiatan"
                      value={vol.description}
                      onChange={(v) => updateVolunteering(vol._id, "description", v)}
                    />
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={addVolunteering}
                className="mt-4 flex items-center gap-1 text-[#1E42AC] text-xs font-semibold hover:underline cursor-pointer"
              >
                <Plus size={13} /> Tambah Volunteering
              </button>
            </SectionCard>

            <SectionCard title="Pengalaman Kerja">
              <div className="flex flex-col gap-5">
                {workExperiences.map((exp, i) => (
                  <div key={exp._id} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-gray-600">Pengalaman {i + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeWorkExperience(exp._id)}
                        className="text-gray-400 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <InputField placeholder="Nama Posisi" value={exp.position} onChange={(v) => updateWorkExperience(exp._id, "position", v)} />
                      <InputField placeholder="Perusahaan" value={exp.company} onChange={(v) => updateWorkExperience(exp._id, "company", v)} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <InputField placeholder="Tipe Kerja" value={exp.type} onChange={(v) => updateWorkExperience(exp._id, "type", v)} />
                      <InputField placeholder="Jan 2023 - Jan 2025" value={exp.period} onChange={(v) => updateWorkExperience(exp._id, "period", v)} />
                    </div>
                    <TextAreaField placeholder="Deskripsi kegiatan kerja" value={exp.description} onChange={(v) => updateWorkExperience(exp._id, "description", v)} />
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={addWorkExperience}
                className="mt-4 flex items-center gap-1 text-[#1E42AC] text-xs font-semibold hover:underline cursor-pointer"
              >
                <Plus size={13} /> Tambah Pengalaman
              </button>
            </SectionCard>

            <SectionCard title="CV (PDF maks 5 MB)">
              {cvFileName ? (
                <div className="flex items-center justify-between bg-[#f7f8ff] border border-[#e0e4ff] rounded-xl px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Paperclip size={16} className="text-[#1E42AC] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0B173D] truncate">{cvFileName}</p>
                      {cvUploadedAt && <p className="text-[10px] text-gray-400">{cvUploadedAt}</p>}
                    </div>
                  </div>
                  <button type="button" onClick={removeCV} className="text-gray-400 hover:text-red-500 cursor-pointer shrink-0">
                    <Trash2 size={15} />
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => cvInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setCvDragging(true);
                  }}
                  onDragLeave={() => setCvDragging(false)}
                  onDrop={handleCvDrop}
                  className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors ${
                    cvDragging ? "border-[#1E42AC] bg-[#eef0f8]" : "border-gray-200 hover:border-[#1E42AC] hover:bg-[#f7f8ff]"
                  }`}
                >
                  <Paperclip size={22} className="text-gray-400" />
                  <p className="text-xs text-gray-500 text-center">
                    Klik atau drag file PDF ke sini
                    <br />
                    <span className="text-[10px]">Disarankan versi CV anonim (tanpa foto/nama) • Maks 5 MB</span>
                  </p>
                </div>
              )}
              <input
                ref={cvInputRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => handleCvFile(e.target.files[0])}
              />
            </SectionCard>

            <div className="flex gap-3 justify-end mt-2">
              <button
                type="button"
                onClick={onBatal}
                className="border border-gray-200 text-gray-600 text-sm font-semibold px-6 py-2.5 rounded-xl hover:bg-gray-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={saving}
                className="bg-[#0B173D] hover:bg-[#1E42AC] disabled:opacity-60 text-white text-sm font-semibold px-6 py-2.5 rounded-xl transition-colors cursor-pointer"
              >
                {saving ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
