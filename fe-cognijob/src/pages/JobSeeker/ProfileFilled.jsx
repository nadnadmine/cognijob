import React, { useState } from 'react';
import {
  MapPin,
  Award,
  Users,
  Download,
  Edit,
  Eye,
  X,
  ShieldCheck,
  ExternalLink,
  User,
} from 'lucide-react';
import { resolveFileUrl } from '../../services/api';

function Section({ title, children }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
      <h3 className="text-sm font-bold text-[#0B173D] mb-4">{title}</h3>
      {children}
    </div>
  );
}

function Chip({ label }) {
  return (
    <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#eef0f8] text-[#0B173D] text-xs font-medium">
      {label}
    </span>
  );
}

function Empty({ text }) {
  return <p className="text-xs text-gray-400">{text}</p>;
}

function getInitials(name = '') {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

export default function ProfileFilled({ profile, onEdit }) {
  const [showAnonPreview, setShowAnonPreview] = useState(false);
  const initials = getInitials(profile.fullName);
  const completeness = profile.profileCompleteness ?? 0;

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B173D]">Profile</h1>
          <p className="text-sm text-gray-500 mt-1">
            Kelola informasi profesionalmu agar rekruter mendapat gambaran lengkap mengenai kemampuan dan pengalamanmu.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setShowAnonPreview(true)}
            className="flex items-center gap-2 bg-[#EEF2FF] border border-[#1E42AC] text-[#1E42AC] hover:bg-[#1E42AC] hover:text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <Eye size={15} />
            Pratinjau Anonim
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="flex items-center gap-2 border border-[#0B173D] text-[#0B173D] hover:bg-[#0B173D] hover:text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <Edit size={14} />
            Edit Profile
          </button>
        </div>
      </div>

      {/* Indikator Kelengkapan Profil */}
      <div className="bg-white rounded-2xl border-2 border-[#CDD6EE] p-5 shadow-sm mb-5">
        <div className="flex justify-between items-center mb-2">
          <span className="text-xs sm:text-sm font-bold text-[#0B173D]">
            Kelengkapan Profil Kompetensi
          </span>
          <span className="text-sm font-bold text-[#1E42AC]">{completeness}%</span>
        </div>
        <div className="w-full h-2.5 bg-[#EAECF9] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#1E42AC] rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, completeness)}%` }}
          />
        </div>
        <p className="text-[11px] text-gray-500 mt-2">
          Profil yang lengkap meningkatkan peluang dilirik rekruter saat proses seleksi anonim (skills, pengalaman, organisasi, CV, portfolio, dan prestasi).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-4">
        {/* LEFT */}
        <div className="flex flex-col gap-4">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 flex flex-col items-center gap-3 shadow-sm">
            {profile.photoUrl ? (
              <img
                src={profile.photoUrl}
                alt={profile.fullName}
                className="w-16 h-16 rounded-full object-cover"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-[#0B173D] flex items-center justify-center text-white font-bold text-xl">
                {initials}
              </div>
            )}

            <div className="text-center">
              <p className="font-bold text-[#0B173D] text-base leading-snug">{profile.fullName}</p>
              {profile.currentPosition && (
                <p className="text-xs text-[#1E42AC] font-medium mt-0.5">{profile.currentPosition}</p>
              )}
              {profile.location && (
                <p className="text-xs text-gray-400 flex items-center justify-center gap-1 mt-1">
                  <MapPin size={11} />
                  {profile.location}
                </p>
              )}
            </div>

            {profile.portfolioLink && (
              <a
                href={profile.portfolioLink}
                target="_blank"
                rel="noreferrer"
                className="w-full flex items-center justify-center gap-1.5 text-[#1E42AC] bg-[#EEF2FF] text-xs font-semibold py-2 rounded-xl hover:bg-[#CDD6EE]/60 transition-colors"
              >
                <ExternalLink size={13} /> Portfolio
              </a>
            )}

            {profile.cvUrl && (
              <a
                href={resolveFileUrl(profile.cvUrl)}
                target="_blank"
                rel="noreferrer"
                className="w-full flex items-center justify-center gap-2 border border-[#0B173D] text-[#0B173D] text-xs font-semibold py-2 rounded-xl hover:bg-[#eef0f8] transition-colors"
              >
                <Download size={13} />
                Unduh CV
              </a>
            )}
          </div>

          <Section title="Skill Utama">
            {profile.skills?.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill, i) => (
                  <Chip key={i} label={skill} />
                ))}
              </div>
            ) : (
              <Empty text="Belum ada skill." />
            )}
          </Section>

          <Section title="Bidang Minat">
            {profile.interests?.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {profile.interests.map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                    <span className="text-[#1E42AC] font-bold">›</span>
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty text="Belum ada bidang minat." />
            )}
          </Section>
        </div>

        {/* RIGHT */}
        <div className="flex flex-col gap-4">
          <Section title="Pengalaman Kerja">
            {profile.workExperiences?.length > 0 ? (
              <div className="flex flex-col gap-5 divide-y divide-gray-50">
                {profile.workExperiences.map((exp, i) => (
                  <div key={i} className={`flex flex-col gap-1 ${i > 0 ? 'pt-4' : ''}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#0B173D]">{exp.company}</p>
                        <p className="text-xs text-[#1E42AC] font-medium">{exp.position}</p>
                      </div>
                      <span className="shrink-0 text-[10px] bg-[#eef0f8] text-[#0B173D] font-medium px-2 py-0.5 rounded-full">
                        {exp.period}
                      </span>
                    </div>
                    {exp.description && (
                      <p className="text-xs text-gray-500 leading-relaxed mt-1">{exp.description}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <Empty text="Belum ada pengalaman kerja." />
            )}
          </Section>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Section title="Prestasi & Penghargaan">
              {profile.achievements?.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {profile.achievements.map((ach, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <Award size={14} className="text-[#1E42AC] mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-[#0B173D]">{ach.title}</p>
                        <p className="text-[10px] text-gray-400">
                          {ach.organizer} {ach.year ? `· ${ach.year}` : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Empty text="Belum ada prestasi." />
              )}
            </Section>

            <Section title="Volunteering & Organisasi">
              {profile.volunteering?.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {profile.volunteering.map((vol, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <Users size={14} className="text-[#1E42AC] mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-[#0B173D]">
                          {vol.organization || vol.name}
                        </p>
                        <p className="text-[10px] text-gray-400">{vol.role}</p>
                        {vol.description && (
                          <p className="text-[10px] text-gray-400 leading-relaxed mt-0.5">
                            {vol.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Empty text="Belum ada volunteering." />
              )}
            </Section>
          </div>
        </div>
      </div>

      {/* Modal Pratinjau Profil Anonim (Tampilan di Mata Recruiter) */}
      {showAnonPreview && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center px-4 py-6">
          <div className="bg-white rounded-[24px] max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 md:p-8 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setShowAnonPreview(false)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-2 text-[#1E42AC] mb-4">
              <ShieldCheck size={20} />
              <h2 className="text-lg font-bold text-[#0B173D]">Pratinjau Profil di Mata Recruiter</h2>
            </div>

            <div className="bg-[#EEF2FF] border border-[#1E42AC]/40 rounded-xl p-3.5 text-[12px] text-[#1E42AC] mb-5">
              Nama lengkap, foto, email, nomor WhatsApp, gender, dan umurmu <strong>disembunyikan otomatis</strong> selama tahap screening awal.
            </div>

            <div className="flex items-center gap-4 pb-4 border-b border-gray-100 mb-5">
              <div className="w-14 h-14 bg-[#CFD6F0] rounded-full flex items-center justify-center text-[#1E42AC]">
                <User size={28} />
              </div>
              <div>
                <p className="font-bold text-[#0B173D] text-base">Kandidat #ANONIM</p>
                <p className="text-xs text-gray-500">Email: hidden@cognijob.com • Identitas Terlindungi</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-bold text-[#1E42AC] uppercase mb-2">Skill Utama</h4>
                <div className="flex flex-wrap gap-2">
                  {profile.skills?.length > 0 ? (
                    profile.skills.map((s, i) => <Chip key={i} label={s} />)
                  ) : (
                    <Empty text="Belum ada skill." />
                  )}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-[#1E42AC] uppercase mb-2">Pengalaman Kerja</h4>
                {profile.workExperiences?.length > 0 ? (
                  <div className="space-y-3">
                    {profile.workExperiences.map((e, i) => (
                      <div key={i} className="border-l-2 border-[#1E42AC] pl-3">
                        <p className="text-sm font-bold text-[#0B173D]">{e.position}</p>
                        <p className="text-xs text-[#1E42AC] font-medium">{e.company} • {e.period}</p>
                        {e.description && <p className="text-xs text-gray-600 mt-1">{e.description}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <Empty text="Belum ada pengalaman kerja." />
                )}
              </div>

              {profile.portfolioLink && (
                <div>
                  <h4 className="text-xs font-bold text-[#1E42AC] uppercase mb-1">Portfolio</h4>
                  <p className="text-xs text-[#1E42AC] break-all">{profile.portfolioLink}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
