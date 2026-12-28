import { useState, useEffect } from 'react';
import { registerJobSeeker, registerRecruiter } from '../services/authServices';
import { fetchCompanies } from '../services/companyServices';
import { useNavigate, useParams } from 'react-router-dom';
import { Eye, EyeOff, Loader2, KeyRound } from 'lucide-react';

import EmailIconImg from '../assets/AuthPages/EmailIcon.png';
import LockIconImg from '../assets/AuthPages/LockIcon.png';
import UserIconImg from '../assets/AuthPages/UserIcon.png';
import LocationIconImg from '../assets/AuthPages/LocationIcon.png';
import PhoneIconImg from '../assets/AuthPages/PhoneIcon.png';
import CompanyIconImg from '../assets/AuthPages/Company.png';

const bgGradient = 'linear-gradient(180deg, #E6CDEE 25.96%, #D6CDEE 50.48%, #CDD6EE 77.88%)';

const cardStyle = {
  background: '#EBECF0',
  border: '1px solid rgba(0,0,0,0.5)',
  boxShadow: '0px 4px 4px rgba(0,0,0,0.25)',
  borderRadius: '20px',
};

const inputStyle = {
  background: '#FFFFFF',
  border: '1px solid #CFD6F0',
  boxShadow: '0px 4px 4px rgba(0,0,0,0.25)',
  borderRadius: '8px',
  height: '44px',
};

const btnPrimaryStyle = {
  background: '#0B173D',
  borderRadius: '8px',
  height: '48px',
  fontFamily: 'Poppins',
  fontWeight: 500,
  fontSize: '18px',
  color: '#FFFFFF',
};

function InputField({ icon, iconNode, placeholder, type = 'text', name, value, onChange, rightEl, onKeyDown, inputMode }) {
  return (
    <div className="flex items-center gap-3 px-3 w-full" style={inputStyle}>
      {icon && <img src={icon} alt="" width={18} height={18} className="shrink-0" />}
      {!icon && iconNode && <span className="shrink-0 text-[#9197A8]">{iconNode}</span>}
      <input
        type={type}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDown}
        inputMode={inputMode}
        className="flex-1 bg-transparent outline-none w-full"
        style={{ fontFamily: 'Poppins', fontSize: '14px', color: '#333' }}
      />
      {rightEl && rightEl}
    </div>
  );
}

export default function Register() {
  const { role } = useParams();
  const navigate = useNavigate();
  const isRecruiter = role === 'recruiter';
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showPw, setShowPw] = useState(false);

  const [companyMode, setCompanyMode] = useState('new'); // 'new' | 'existing'
  const [existingCompanies, setExistingCompanies] = useState([]);

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    location: '',
    whatsapp: '',
    company: '',
    industry: '',
    companyLocation: '',
    existingCompanyId: '',
    inviteCode: '',
  });

  useEffect(() => {
    if (isRecruiter && companyMode === 'existing' && existingCompanies.length === 0) {
      fetchCompanies({ limit: 100 })
        .then((res) => {
          const list = res.data?.data?.companies || [];
          setExistingCompanies(list);
        })
        .catch(() => {});
    }
  }, [isRecruiter, companyMode, existingCompanies.length]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errorMessage) setErrorMessage('');
  };

  const handleWhatsappKeyDown = (e) => {
    const allowedKeys = ['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End', '+'];
    if (!allowedKeys.includes(e.key) && !/^\d$/.test(e.key)) {
      e.preventDefault();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setErrorMessage('Nama depan dan nama belakang wajib diisi.');
      return;
    }
    if (!form.email.trim() || form.password.length < 8) {
      setErrorMessage('Email valid dan kata sandi minimal 8 karakter wajib diisi.');
      return;
    }

    setLoading(true);

    try {
      let response;
      if (isRecruiter) {
        if (companyMode === 'new' && !form.company.trim()) {
          setErrorMessage('Nama perusahaan wajib diisi.');
          setLoading(false);
          return;
        }
        if (companyMode === 'existing' && (!form.existingCompanyId || !form.inviteCode.trim())) {
          setErrorMessage('Pilih perusahaan dan masukkan kode undangan perusahaan.');
          setLoading(false);
          return;
        }

        const recruiterPayload =
          companyMode === 'new'
            ? {
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                email: form.email.trim(),
                password: form.password,
                companyMode: 'new',
                newCompany: {
                  companyName: form.company.trim(),
                  industry: form.industry.trim() || undefined,
                  location: form.companyLocation.trim() || undefined,
                },
              }
            : {
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                email: form.email.trim(),
                password: form.password,
                companyMode: 'existing',
                existingCompanyId: form.existingCompanyId,
                inviteCode: form.inviteCode.trim(),
              };

        response = await registerRecruiter(recruiterPayload);
        if (response?.success) {
          navigate('/recruiter/dashboard', { replace: true });
          return;
        }
      } else {
        if (!form.location.trim() || !form.whatsapp.trim()) {
          setErrorMessage('Lokasi dan nomor WhatsApp aktif wajib diisi.');
          setLoading(false);
          return;
        }

        const seekerPayload = {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim(),
          password: form.password,
          location: form.location.trim(),
          whatsappNumber: form.whatsapp.trim(),
        };

        response = await registerJobSeeker(seekerPayload);
        if (response?.success) {
          navigate('/jobseeker/joblisting', { replace: true });
          return;
        }
      }

      navigate('/login');
    } catch (error) {
      const errorDetail = error.response?.data;
      const firstFieldErr = errorDetail?.details?.fieldErrors
        ? Object.values(errorDetail.details.fieldErrors).flat()[0]
        : null;
      setErrorMessage(firstFieldErr || errorDetail?.message || 'Registrasi gagal. Periksa kembali datamu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center px-4 py-8"
      style={{ background: bgGradient }}
    >
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-md flex flex-col px-6 sm:px-8 py-6 max-h-[95vh] overflow-y-auto scrollbar-hide"
        style={cardStyle}
      >
        <button
          type="button"
          onClick={() => navigate('/register')}
          className="absolute top-6 left-6 hover:opacity-60 transition-opacity cursor-pointer"
          aria-label="Kembali"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path
              d="M19 12H5M5 12L12 19M5 12L12 5"
              stroke="#0B173D"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <h2
          className="text-center mt-4 mb-2"
          style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: '18px', color: '#000000' }}
        >
          Mari Bergabung dengan CogniJob
        </h2>

        <p
          className="text-center mb-4"
          style={{ fontFamily: 'Poppins', fontWeight: 400, fontSize: '14px', color: '#000000' }}
        >
          Kamu sedang membuat akun sebagai{' '}
          <strong>{isRecruiter ? 'Recruiter' : 'Job Seeker'}</strong>.
        </p>

        <div className="w-full flex flex-col gap-3 mb-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InputField
              icon={UserIconImg}
              placeholder="Nama Depan"
              name="firstName"
              value={form.firstName}
              onChange={handleChange}
            />
            <InputField
              icon={UserIconImg}
              placeholder="Nama Belakang"
              name="lastName"
              value={form.lastName}
              onChange={handleChange}
            />
          </div>

          <InputField
            icon={EmailIconImg}
            placeholder="Email"
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
          />

          <InputField
            icon={LockIconImg}
            placeholder="Password (min. 8 karakter)"
            type={showPw ? 'text' : 'password'}
            name="password"
            value={form.password}
            onChange={handleChange}
            rightEl={
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="shrink-0 outline-none text-[#9197A8] hover:text-[#0B173D] transition-colors cursor-pointer"
              >
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            }
          />

          {!isRecruiter && (
            <>
              <InputField
                icon={LocationIconImg}
                placeholder="Masukkan lokasimu (Kota & Provinsi)"
                name="location"
                value={form.location}
                onChange={handleChange}
              />
              <InputField
                icon={PhoneIconImg}
                placeholder="Nomor WhatsApp (cth: 081234567890)"
                type="tel"
                name="whatsapp"
                value={form.whatsapp}
                onChange={handleChange}
                onKeyDown={handleWhatsappKeyDown}
                inputMode="tel"
              />
            </>
          )}

          {isRecruiter && (
            <>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <button
                  type="button"
                  onClick={() => setCompanyMode('new')}
                  className={`py-2 px-3 rounded-lg text-[12px] font-semibold transition-all cursor-pointer border ${
                    companyMode === 'new'
                      ? 'bg-[#0B173D] text-white border-[#0B173D]'
                      : 'bg-white text-[#0B173D] border-[#CFD6F0]'
                  }`}
                >
                  Perusahaan Baru
                </button>
                <button
                  type="button"
                  onClick={() => setCompanyMode('existing')}
                  className={`py-2 px-3 rounded-lg text-[12px] font-semibold transition-all cursor-pointer border ${
                    companyMode === 'existing'
                      ? 'bg-[#0B173D] text-white border-[#0B173D]'
                      : 'bg-white text-[#0B173D] border-[#CFD6F0]'
                  }`}
                >
                  Gabung Perusahaan
                </button>
              </div>

              {companyMode === 'new' ? (
                <>
                  <InputField
                    icon={CompanyIconImg}
                    placeholder="Nama Perusahaan"
                    name="company"
                    value={form.company}
                    onChange={handleChange}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <InputField
                      icon={CompanyIconImg}
                      placeholder="Industri (opsional)"
                      name="industry"
                      value={form.industry}
                      onChange={handleChange}
                    />
                    <InputField
                      icon={LocationIconImg}
                      placeholder="Lokasi (opsional)"
                      name="companyLocation"
                      value={form.companyLocation}
                      onChange={handleChange}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-3 px-3 w-full" style={inputStyle}>
                    <img src={CompanyIconImg} alt="" width={18} height={18} className="shrink-0" />
                    <select
                      name="existingCompanyId"
                      value={form.existingCompanyId}
                      onChange={handleChange}
                      className="flex-1 bg-transparent outline-none text-[14px] text-[#333] cursor-pointer"
                    >
                      <option value="">Pilih Perusahaan Terdaftar...</option>
                      {existingCompanies.map((c) => (
                        <option key={c.companyId} value={c.companyId}>
                          {c.companyName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <InputField
                    iconNode={<KeyRound size={17} />}
                    placeholder="Kode Undangan Perusahaan (cth: CGJ-XXXX)"
                    name="inviteCode"
                    value={form.inviteCode}
                    onChange={handleChange}
                  />
                </>
              )}
            </>
          )}
        </div>

        {!isRecruiter && (
          <p
            className="w-full mb-4 text-left"
            style={{ fontFamily: 'Poppins', fontWeight: 400, fontSize: '12px', color: '#6A6D73', lineHeight: '18px' }}
          >
            Pastikan nomor WhatsApp kamu aktif agar dapat dihubungi perusahaan setelah kamu menyetujui pembukaan identitas.
          </p>
        )}

        {errorMessage && (
          <div className="w-full bg-[#FEE2E2] border border-[#EF4444]/40 text-[#B91C1C] text-[12px] font-medium px-3 py-2 rounded-lg mb-4">
            {errorMessage}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 hover:opacity-90 transition-all mb-5 mt-1 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
          style={btnPrimaryStyle}
        >
          {loading && <Loader2 size={18} className="animate-spin" />}
          {loading ? 'Mendaftarkan...' : 'Daftar'}
        </button>

        <p
          className="text-center"
          style={{ fontFamily: 'Poppins', fontWeight: 500, fontSize: '14px', color: '#000000' }}
        >
          Sudah punya akun?{' '}
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="font-semibold hover:underline bg-transparent border-none p-0 cursor-pointer"
            style={{ color: '#1E42AC' }}
          >
            Masuk di sini
          </button>
        </p>
      </form>
    </div>
  );
}
