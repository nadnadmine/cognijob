import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ChevronUp,
  Check,
  X,
  Loader2,
  ShieldCheck,
  Unlock,
  MessageCircle,
} from 'lucide-react';
import { fetchApplications } from '../../services/jobseekerServices';
import { revealApplicationIdentity } from '../../services/jobServices';

const statusStyles = {
  Submitted: { text: '#4D5EA0', bg: '#C7DAE6', line: '#4D5EA0', bgLight: 'rgba(199, 218, 230, 0.5)' },
  Reviewed: { text: '#A0459A', bg: '#DBD6F0', line: '#A0459A', bgLight: 'rgba(219, 214, 240, 0.5)' },
  'Next Stage': { text: '#6C662F', bg: '#F1E0AD', line: '#6C662F', bgLight: 'rgba(241, 224, 173, 0.5)' },
  Accepted: { text: '#328C4A', bg: '#D9ECD6', line: '#328C4A', bgLight: 'rgba(217, 236, 214, 0.5)' },
  Rejected: { text: '#942D0D', bg: '#EDAEAE', line: '#942D0D', bgLight: 'rgba(237, 174, 174, 0.5)' },
};

export default function ApplicantStatus() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [revealingId, setRevealingId] = useState(null);

  const [activeTab, setActiveTab] = useState('All');
  const [expandedId, setExpandedId] = useState(null);

  const tabNames = ['All', 'Submitted', 'Reviewed', 'Next Stage', 'Accepted', 'Rejected'];
  const stepLabels = ['Submitted', 'Reviewed', 'Next Stage', 'Accepted'];

  const formatApplicationData = (apiApps) => {
    const statusMap = {
      applied: 'Submitted',
      submitted: 'Submitted',
      screening: 'Reviewed',
      reviewed: 'Reviewed',
      next_stage: 'Next Stage',
      interview: 'Next Stage',
      offer: 'Accepted',
      accepted: 'Accepted',
      rejected: 'Rejected',
    };

    return apiApps.map((app) => {
      const rawStatus = (app.recruiterStatus || app.applicantStatus || 'submitted').toLowerCase();
      const mappedStatus = statusMap[rawStatus] || 'Submitted';

      const companyWords = (app.companyName || 'Perusahaan').split(' ');
      const initials = companyWords.slice(0, 2).map((w) => w[0]).join('').toUpperCase();
      const details = `${app.jobLocation || 'Remote'} • ${app.jobEmploymentType || 'Full-time'}`;

      const appliedDateStr = new Date(app.appliedAt).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      const updatedAtStr = new Date(app.updatedAt).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
      });

      const message =
        app.contextMessage ||
        (mappedStatus === 'Accepted'
          ? 'Selamat! Offer sudah dikirim. Cek detail offer di Messages dan balas secepatnya.'
          : mappedStatus === 'Next Stage'
            ? 'Selamat! Lamaran kamu lanjut ke tahap berikutnya. Silakan cek pesan untuk detail jadwal.'
            : mappedStatus === 'Reviewed'
              ? 'Profil anonim kamu sedang dievaluasi oleh tim rekruter.'
              : mappedStatus === 'Submitted'
                ? 'Lamaran terkirim secara anonim dan menunggu review recruiter.'
                : 'Lamaran tidak dilanjutkan. Tetap semangat melamar ke posisi lainnya!');

      return {
        id: app.applicationId,
        company: app.companyName,
        companyLogoUrl: app.companyLogoUrl || null,
        title: app.jobTitle,
        initials,
        details,
        status: mappedStatus,
        recruiterStatus: app.recruiterStatus,
        isAnonymous: app.isAnonymous,
        isIdentityRevealed: Boolean(app.isIdentityRevealed),
        updatedAt: updatedAtStr,
        appliedDate: appliedDateStr,
        location: app.jobLocation,
        bgColor: '#112664',
        message,
      };
    });
  };

  const loadApplications = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetchApplications();
      if (response.data?.success) {
        setApplications(formatApplicationData(response.data.data.applications || []));
      }
    } catch {
      setError('Gagal memuat status lamaran. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const handleRevealIdentity = async (applicationId) => {
    setRevealingId(applicationId);
    try {
      const res = await revealApplicationIdentity(applicationId);
      if (res.data?.success) {
        setApplications((prev) =>
          prev.map((a) => (a.id === applicationId ? { ...a, isIdentityRevealed: true } : a))
        );
      }
    } catch {
      // handled gracefully
    } finally {
      setRevealingId(null);
    }
  };

  const getStepIndex = (status) => {
    switch (status) {
      case 'Submitted': return 0;
      case 'Reviewed': return 1;
      case 'Next Stage': return 2;
      case 'Accepted': return 3;
      case 'Rejected': return 3;
      default: return 0;
    }
  };

  const getCount = (tab) => {
    if (tab === 'All') return applications.length;
    return applications.filter((app) => app.status === tab).length;
  };

  const filteredApps = applications.filter((app) =>
    activeTab === 'All' ? true : app.status === activeTab
  );

  if (loading) {
    return (
      <div className="w-full flex justify-center items-center min-h-[70vh] bg-[#FBFAFF]">
        <Loader2 className="w-10 h-10 animate-spin text-[#1E42AC]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full flex flex-col items-center justify-center min-h-[70vh] bg-[#FBFAFF]">
        <p className="text-[#942D0D] font-bold">{error}</p>
        <button
          type="button"
          onClick={loadApplications}
          className="mt-4 px-4 py-2 bg-[#1E42AC] text-white rounded-lg cursor-pointer"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col min-h-screen pb-10 bg-[#FBFAFF] font-['Poppins']">
      <div className="w-full max-w-[1000px] mx-auto px-4 md:px-8 pt-8">
        {/* Ringkasan Status */}
        <div className="bg-white border-2 border-[#CDD6EE] rounded-[20px] p-6 mb-8 shadow-sm">
          <h2 className="text-center font-bold text-[15px] text-[#B4B2A9] mb-5">
            Ringkasan Status Semua Lamaran Kamu
          </h2>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-4 justify-items-center">
            {[
              { label: 'Submitted', bg: 'bg-[#AEC9DA]/50', text: 'text-[#4D5EA0]' },
              { label: 'Reviewed', bg: 'bg-[#B8ADE3]/40', text: 'text-[#7E449A]' },
              { label: 'Next Stage', bg: 'bg-[#E3C25D]/40', text: 'text-[#6C662F]' },
              { label: 'Accepted', bg: 'bg-[#D9ECD6]', text: 'text-[#328C4A]' },
              { label: 'Rejected', bg: 'bg-[#DB5D5D]/40', text: 'text-[#942D0D]' },
            ].map((item) => (
              <div key={item.label} className="flex flex-col items-center">
                <div
                  className={`w-[58px] h-[58px] sm:w-[64px] sm:h-[64px] ${item.bg} rounded-[16px] flex items-center justify-center font-bold text-[18px] ${item.text} mb-2`}
                >
                  {getCount(item.label)}
                </div>
                <span className={`font-bold text-[11px] ${item.text}`}>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-5 md:justify-between items-center mb-6 border-b-2 border-gray-100 overflow-x-auto hide-scrollbar relative">
          {tabNames.map((name) => {
            const isActive = activeTab === name;
            return (
              <button
                key={name}
                type="button"
                onClick={() => {
                  setActiveTab(name);
                  setExpandedId(null);
                }}
                className={`pb-3 text-[13px] md:text-[15px] whitespace-nowrap relative transition-all cursor-pointer ${
                  isActive ? 'text-[#1E42AC] font-bold' : 'text-gray-400 font-semibold hover:text-gray-600'
                }`}
              >
                {name} ({getCount(name)})
                {isActive && (
                  <div className="absolute bottom-[-2px] left-0 w-full h-[3px] bg-[#1E42AC] rounded-t-full" />
                )}
              </button>
            );
          })}
        </div>

        {/* List Lamaran */}
        <div className="space-y-4">
          {filteredApps.length > 0 ? (
            filteredApps.map((app) => {
              const isExpanded = expandedId === app.id;
              const currentStep = getStepIndex(app.status);
              const canReveal =
                app.isAnonymous &&
                !app.isIdentityRevealed &&
                ['Next Stage', 'Accepted'].includes(app.status);

              return (
                <div
                  key={app.id}
                  className="bg-white border-2 border-[#CDD6EE] rounded-[20px] overflow-hidden shadow-sm transition-all duration-300"
                >
                  <div
                    onClick={() => setExpandedId(isExpanded ? null : app.id)}
                    className="p-5 flex justify-between items-center gap-3 cursor-pointer hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex gap-4 items-center min-w-0">
                      {app.companyLogoUrl ? (
                        <img
                          src={app.companyLogoUrl}
                          alt={app.company}
                          className="w-12 h-12 rounded-xl object-cover border border-black/10 shrink-0"
                        />
                      ) : (
                        <div
                          className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-xl shrink-0"
                          style={{ backgroundColor: app.bgColor }}
                        >
                          {app.initials}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="font-bold text-[15px] text-[#0B173D] leading-tight truncate">
                          {app.title}
                        </h3>
                        <p className="font-medium text-[13px] text-gray-400 mt-0.5 truncate">
                          {app.company}
                        </p>
                        <p className="font-medium text-[11px] text-gray-400 mt-1 truncate">
                          {app.details}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end justify-between gap-2 shrink-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[11px] text-[#C3C1B9]">{app.updatedAt}</span>
                        <div className="text-[#B4B2A9]">
                          {isExpanded ? <ChevronUp size={18} strokeWidth={3} /> : <ChevronDown size={18} strokeWidth={3} />}
                        </div>
                      </div>

                      <div
                        className="px-3 py-1 rounded-[8px] shadow-sm flex items-center justify-center"
                        style={{ backgroundColor: statusStyles[app.status].bg }}
                      >
                        <span className="font-bold text-[11px]" style={{ color: statusStyles[app.status].text }}>
                          {app.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-5 pb-6 pt-6 border-t-2 border-[#CDD6EE] animate-fade-in">
                      {/* Progress Bar */}
                      <div className="relative max-w-[650px] mx-auto mb-12 px-4 sm:px-8">
                        <div className="absolute left-8 right-8 top-1/2 -translate-y-1/2 h-[2px] bg-gray-200" />
                        <div
                          className="absolute left-8 top-1/2 -translate-y-1/2 h-[2px] transition-all duration-500"
                          style={{
                            width: `calc(${(currentStep / (stepLabels.length - 1)) * 100}% - 2rem)`,
                            backgroundColor:
                              app.status === 'Rejected' ? '#C3C1B9' : statusStyles[app.status].line,
                          }}
                        />

                        <div className="flex justify-between items-center relative z-10">
                          {stepLabels.map((step, idx) => {
                            const isPast = idx < currentStep;
                            const isCurrent = idx === currentStep;
                            const isRejected = app.status === 'Rejected' && isCurrent;

                            return (
                              <div key={step} className="flex flex-col items-center relative">
                                <div
                                  className="w-[38px] h-[38px] sm:w-[45px] sm:h-[45px] rounded-full flex items-center justify-center font-bold text-[13px] transition-all"
                                  style={{
                                    backgroundColor:
                                      (isPast || isCurrent) && !isRejected
                                        ? statusStyles[app.status].bg
                                        : '#FFFFFF',
                                    border:
                                      isRejected || (!isPast && !isCurrent)
                                        ? '2px solid #CDD6EE'
                                        : 'none',
                                    color: isRejected
                                      ? '#942D0D'
                                      : isPast || isCurrent
                                        ? statusStyles[app.status].line
                                        : '#B4B2A9',
                                  }}
                                >
                                  {isPast ? (
                                    <Check size={20} color={statusStyles[app.status].line} strokeWidth={3} />
                                  ) : isRejected ? (
                                    <X size={18} color="#942D0D" strokeWidth={3} />
                                  ) : (
                                    idx + 1
                                  )}
                                </div>
                                <span className="absolute -bottom-7 text-[10px] sm:text-[12px] font-bold whitespace-nowrap text-[#0B173D]">
                                  {step}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Metadata Cards */}
                      <div className="mt-14 w-full max-w-[700px] mx-auto grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="bg-white border-2 border-[#CDD6EE] rounded-xl px-4 py-3 shadow-sm">
                          <span className="text-[10px] font-bold text-gray-400 uppercase block">Dilamar</span>
                          <span className="mt-1 text-[13px] font-bold text-[#0B173D] block">{app.appliedDate}</span>
                        </div>
                        <div className="bg-white border-2 border-[#CDD6EE] rounded-xl px-4 py-3 shadow-sm">
                          <span className="text-[10px] font-bold text-gray-400 uppercase block">Update Terakhir</span>
                          <span className="mt-1 text-[13px] font-bold text-[#0B173D] block">{app.updatedAt}</span>
                        </div>
                        <div className="bg-white border-2 border-[#CDD6EE] rounded-xl px-4 py-3 shadow-sm">
                          <span className="text-[10px] font-bold text-gray-400 uppercase block">Privasi Identitas</span>
                          <span className="mt-1 text-[13px] font-bold text-[#1E42AC] block">
                            {app.isAnonymous && !app.isIdentityRevealed
                              ? 'Anonim (Terlindungi)'
                              : 'Dibuka ke Recruiter'}
                          </span>
                        </div>
                      </div>

                      {/* Status Banner */}
                      <div
                        className="mt-4 w-full max-w-[700px] mx-auto p-4 rounded-xl border-2"
                        style={{
                          backgroundColor: statusStyles[app.status].bgLight,
                          borderColor: statusStyles[app.status].line,
                        }}
                      >
                        <h4 className="font-bold text-[13px] mb-1" style={{ color: statusStyles[app.status].line }}>
                          {app.status === 'Accepted'
                            ? 'Selamat! Kamu Diterima'
                            : app.status === 'Next Stage'
                              ? 'Lolos ke Tahap Selanjutnya'
                              : app.status === 'Reviewed'
                                ? 'Sedang Dalam Review Recruiter'
                                : app.status === 'Submitted'
                                  ? 'Lamaran Terkirim. Menunggu Review.'
                                  : 'Lamaran Tidak Dilanjutkan.'}
                        </h4>
                        <p className="font-medium text-[12px] text-[#0B173D] leading-relaxed">
                          {app.message}
                        </p>
                      </div>

                      {/* Consented Identity Reveal (Fase 2 Anonymous Hiring) */}
                      {canReveal && (
                        <div className="mt-4 w-full max-w-[700px] mx-auto bg-[#EEF2FF] border-2 border-[#1E42AC] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <ShieldCheck size={20} className="text-[#1E42AC] shrink-0 mt-0.5" />
                            <div>
                              <h5 className="text-[13px] font-bold text-[#0B173D]">
                                Persetujuan Pembukaan Identitas (Tahap Lanjut)
                              </h5>
                              <p className="text-[12px] text-gray-600 mt-0.5">
                                Kamu sudah lolos tahap screening anonim! Setujui pembukaan nama, email, dan WhatsApp agar recruiter dapat menghubungi untuk jadwal wawancara.
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={revealingId === app.id}
                            onClick={() => handleRevealIdentity(app.id)}
                            className="px-4 py-2 bg-[#1E42AC] text-white rounded-xl text-[12px] font-semibold hover:bg-[#153285] transition-colors flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
                          >
                            {revealingId === app.id ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Unlock size={14} />
                            )}
                            Izinkan Buka Identitas
                          </button>
                        </div>
                      )}

                      {/* Shortcut ke Messages saat lanjut */}
                      {['Reviewed', 'Next Stage', 'Accepted'].includes(app.status) && (
                        <div className="mt-4 w-full max-w-[700px] mx-auto flex justify-end">
                          <button
                            type="button"
                            onClick={() => navigate('/jobseeker/messages')}
                            className="px-4 py-2 border border-[#1E42AC] text-[#1E42AC] rounded-xl text-[12px] font-semibold hover:bg-[#1E42AC] hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer"
                          >
                            <MessageCircle size={15} /> Cek Pesan Recruiter
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="text-center py-10 bg-white border-2 border-dashed border-[#CDD6EE] rounded-[20px]">
              <p className="font-medium text-[13px] text-gray-500">
                Belum ada lamaran dengan status &quot;{activeTab}&quot;.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
