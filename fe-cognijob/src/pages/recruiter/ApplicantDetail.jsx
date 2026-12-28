import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  Loader2,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Eye,
  User,
  MessageCircle,
  ShieldCheck,
  Unlock,
  Award,
  Users,
  ExternalLink,
  Mail,
  Phone,
  MapPin,
} from 'lucide-react';
import { getApplicantDetail, updateApplicantStatus } from '../../services/jobServices';
import { openConversation } from '../../services/conversationServices';
import { resolveFileUrl } from '../../services/api';

const safeParseList = (data) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (typeof data === 'string') {
    try {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return data.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
};

const ApplicantDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [applicant, setApplicant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const fetchDetail = useCallback(async () => {
    try {
      setLoading(true);
      const response = await getApplicantDetail(id);
      const data = response.data?.data || response.data;
      setApplicant(data);
    } catch {
      setApplicant(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) fetchDetail();
  }, [id, fetchDetail]);

  const updateStatus = async (newStatus) => {
    setUpdating(true);
    setFeedbackMsg('');
    try {
      await updateApplicantStatus(id, newStatus);
      await fetchDetail();
    } catch (error) {
      setFeedbackMsg(error.response?.data?.message || 'Gagal mengubah status pelamar.');
    } finally {
      setUpdating(false);
    }
  };

  // Recruiter dapat memulai percakapan dengan kandidat (termasuk kandidat anonim) via applicationId
  const handleStartChat = async () => {
    if (!applicant) return;
    setChatLoading(true);
    setFeedbackMsg('');
    try {
      const res = await openConversation(applicant.applicationId || id);
      const convId = res.data?.data?.conversationId;
      navigate('/recruiter/messages', {
        state: convId ? { conversationId: convId } : undefined,
      });
    } catch (err) {
      setFeedbackMsg(err.response?.data?.message || 'Gagal membuka percakapan dengan kandidat.');
    } finally {
      setChatLoading(false);
    }
  };

  const renderWorkExperience = (experienceData) => {
    const expArray = safeParseList(experienceData);
    if (expArray.length === 0) {
      return <p className="text-gray-400 text-[13px] italic">Pelamar belum mencantumkan pengalaman kerja.</p>;
    }
    if (typeof expArray[0] === 'string') {
      return <p className="text-gray-600 text-[13px] leading-relaxed whitespace-pre-line">{experienceData}</p>;
    }

    return (
      <div className="space-y-4">
        {expArray.map((exp, idx) => (
          <div key={exp.id || exp._id || idx} className="border-l-2 border-[#1E42AC] pl-4 py-1">
            <h4 className="font-bold text-[#0B173D] text-[14px]">
              {exp.position || exp.namaPosit || 'Posisi Pekerjaan'}
            </h4>
            <p className="text-[#1E42AC] font-semibold text-[13px]">
              {exp.company || exp.perusahaan || 'Perusahaan'}
            </p>
            <p className="text-gray-400 text-[12px] mb-1.5 font-medium">
              {exp.period || exp.periode || '-'} {exp.type || exp.tipeKerja ? `• ${exp.type || exp.tipeKerja}` : ''}
            </p>
            {exp.description && (
              <p className="text-gray-600 text-[13px] leading-relaxed text-justify mt-1">
                {exp.description}
              </p>
            )}
          </div>
        ))}
      </div>
    );
  };

  const renderActionButtons = () => {
    const status = applicant.recruiterStatus;

    if (status === 'accepted' || status === 'rejected') {
      return (
        <div className="text-[13px] font-semibold text-gray-500 text-center py-4 bg-gray-50 rounded-xl border border-gray-100">
          Proses rekrutmen untuk pelamar ini telah selesai ({status}).
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {status === 'submitted' && (
          <button
            type="button"
            disabled={updating}
            onClick={() => updateStatus('reviewed')}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#6B5BAE] text-white rounded-xl font-semibold hover:opacity-90 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Eye size={18} /> Tandai Telah Direview
          </button>
        )}
        {status === 'reviewed' && (
          <button
            type="button"
            disabled={updating}
            onClick={() => updateStatus('next_stage')}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#1E42AC] text-white rounded-xl font-semibold hover:bg-[#153285] transition-colors cursor-pointer disabled:opacity-60"
          >
            <ArrowRight size={18} /> Pindah ke Next Stage
          </button>
        )}
        {status === 'next_stage' && (
          <button
            type="button"
            disabled={updating}
            onClick={() => updateStatus('accepted')}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#328C4A] text-white rounded-xl font-semibold hover:opacity-90 transition-colors cursor-pointer disabled:opacity-60"
          >
            <CheckCircle2 size={18} /> Terima Kandidat
          </button>
        )}

        <button
          type="button"
          disabled={updating}
          onClick={() => updateStatus('rejected')}
          className="w-full flex items-center justify-center gap-2 py-2.5 border-2 border-red-500 text-red-600 rounded-xl font-semibold hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-60"
        >
          <XCircle size={18} /> Tolak Lamaran
        </button>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#FBFAFF]">
        <Loader2 className="animate-spin text-[#1E42AC]" size={40} />
      </div>
    );
  }

  if (!applicant) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center font-bold text-gray-500 bg-[#FBFAFF]">
        Data pelamar tidak ditemukan.
      </div>
    );
  }

  const skillsList = safeParseList(applicant.skills);
  const interestsList = safeParseList(applicant.interests);
  const awardsList = safeParseList(applicant.awards);
  const orgList = safeParseList(applicant.organizationExperience);
  const isMasked = applicant.isAnonymous && !applicant.isIdentityRevealed;

  return (
    <div className="max-w-6xl mx-auto font-poppins p-4 md:p-8 bg-[#FBFAFF] min-h-screen">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-6 flex items-center gap-2 text-[#1E42AC] font-semibold hover:underline text-[13px] cursor-pointer"
      >
        <ChevronLeft size={18} /> Kembali ke Daftar Pelamar
      </button>

      {feedbackMsg && (
        <div className="mb-5 bg-[#FEE2E2] text-[#B91C1C] px-4 py-3 rounded-xl text-sm font-medium">
          {feedbackMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-6 border-b border-gray-100">
            <div className="flex items-center gap-4">
              {!isMasked && applicant.photoUrl ? (
                <img
                  src={applicant.photoUrl}
                  alt={applicant.name}
                  className="w-[68px] h-[68px] rounded-full object-cover shrink-0 border-2 border-[#CDD6EE]"
                />
              ) : (
                <div className="w-[68px] h-[68px] bg-[#CFD6F0] rounded-full flex items-center justify-center text-[#1E42AC] shrink-0">
                  <User size={34} />
                </div>
              )}
              <div>
                <h1 className="text-[20px] md:text-[22px] font-bold text-[#0B173D]">
                  {applicant.name || applicant.candidateAlias || 'Kandidat Anonim'}
                </h1>
                <p className="text-gray-500 text-[12px] md:text-[13px] font-medium mt-0.5">
                  Posisi: <strong className="text-[#0B173D]">{applicant.jobTitle || '-'}</strong> • Melamar:{' '}
                  {new Date(applicant.appliedAt).toLocaleDateString('id-ID', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
                <div className="mt-2">
                  {isMasked ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF2FF] text-[#1E42AC] text-[11px] font-bold">
                      <ShieldCheck size={13} /> Mode Anonim Aktif (Blind Screening)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D1FADF] text-[#027A48] text-[11px] font-bold">
                      <Unlock size={13} /> Identitas Dibuka oleh Kandidat
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={chatLoading}
              onClick={handleStartChat}
              className="px-4 py-2.5 bg-[#EEF2FF] text-[#1E42AC] border border-[#1E42AC]/30 rounded-xl flex items-center justify-center gap-2 hover:bg-[#1E42AC] hover:text-white transition-colors shadow-sm text-xs font-bold shrink-0 cursor-pointer disabled:opacity-60"
            >
              {chatLoading ? <Loader2 size={16} className="animate-spin" /> : <MessageCircle size={16} />}
              Kirim Pesan
            </button>
          </div>

          {/* Info Kontak (Hanya tampil jika identitas sudah dibuka kandidat) */}
          {!isMasked && (
            <div className="mb-6 bg-[#D1FADF]/40 border border-[#027A48]/20 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[#0B173D]">
              <div className="flex items-center gap-2">
                <Mail size={14} className="text-[#027A48] shrink-0" />
                <span className="truncate">{applicant.email || '-'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone size={14} className="text-[#027A48] shrink-0" />
                <span>{applicant.whatsappNumber || '-'}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin size={14} className="text-[#027A48] shrink-0" />
                <span className="truncate">{applicant.location || '-'}</span>
              </div>
            </div>
          )}

          <div className="space-y-7">
            {/* Pengalaman Kerja */}
            <div>
              <h3 className="font-bold text-[16px] text-[#1E42AC] mb-3">Pengalaman Kerja</h3>
              <div className="bg-[#FBFAFF] p-5 rounded-xl border border-gray-100">
                {renderWorkExperience(applicant.workExperience)}
              </div>
            </div>

            {/* Keahlian */}
            <div>
              <h3 className="font-bold text-[16px] text-[#1E42AC] mb-3">Keahlian (Skills)</h3>
              {skillsList.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {skillsList.map((s, i) => (
                    <span
                      key={i}
                      className="px-4 py-1.5 bg-[#EAECF9] text-[#1E42AC] border border-[#CDD6EE] rounded-lg text-[12px] font-semibold"
                    >
                      {String(s).trim()}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-[13px] italic">Tidak ada keahlian yang ditambahkan.</p>
              )}
            </div>

            {/* Bidang Minat */}
            {interestsList.length > 0 && (
              <div>
                <h3 className="font-bold text-[16px] text-[#1E42AC] mb-3">Bidang Minat</h3>
                <div className="flex flex-wrap gap-2">
                  {interestsList.map((item, i) => (
                    <span
                      key={i}
                      className="px-3.5 py-1 bg-[#F3EBF7] text-[#6B5BAE] rounded-full text-[12px] font-semibold"
                    >
                      {String(item)}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Prestasi & Organisasi */}
            {(awardsList.length > 0 || orgList.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {awardsList.length > 0 && (
                  <div className="bg-[#FBFAFF] p-4 rounded-xl border border-gray-100">
                    <h4 className="font-bold text-[14px] text-[#1E42AC] mb-3 flex items-center gap-1.5">
                      <Award size={15} /> Prestasi & Penghargaan
                    </h4>
                    <div className="space-y-2.5">
                      {awardsList.map((a, idx) => (
                        <div key={idx}>
                          <p className="text-xs font-bold text-[#0B173D]">{a.title || String(a)}</p>
                          {(a.organizer || a.year) && (
                            <p className="text-[11px] text-gray-400">
                              {a.organizer} {a.year ? `• ${a.year}` : ''}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {orgList.length > 0 && (
                  <div className="bg-[#FBFAFF] p-4 rounded-xl border border-gray-100">
                    <h4 className="font-bold text-[14px] text-[#1E42AC] mb-3 flex items-center gap-1.5">
                      <Users size={15} /> Organisasi & Volunteering
                    </h4>
                    <div className="space-y-2.5">
                      {orgList.map((o, idx) => (
                        <div key={idx}>
                          <p className="text-xs font-bold text-[#0B173D]">
                            {o.organization || o.name || String(o)}
                          </p>
                          {o.role && <p className="text-[11px] text-[#1E42AC] font-medium">{o.role}</p>}
                          {o.description && <p className="text-[11px] text-gray-500 mt-0.5">{o.description}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Portfolio & CV */}
            <div className="flex flex-wrap gap-3 pt-2">
              {applicant.cvUrl && (
                <a
                  href={resolveFileUrl(applicant.cvUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 border-2 border-[#1E42AC] text-[#1E42AC] rounded-xl font-bold text-[13px] hover:bg-[#1E42AC] hover:text-white transition-all shadow-sm"
                >
                  Lihat Dokumen CV (PDF) <ExternalLink size={15} />
                </a>
              )}
              {applicant.portfolioLink && (
                <a
                  href={applicant.portfolioLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#EAECF9] text-[#0B173D] rounded-xl font-bold text-[13px] hover:bg-[#CDD6EE] transition-all"
                >
                  Buka Portfolio <ExternalLink size={15} />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar Actions */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
            <h3 className="font-bold text-[16px] text-[#0B173D] mb-4 border-b border-gray-100 pb-3">
              Status Saat Ini
            </h3>
            <div className="flex flex-col items-center gap-3">
              <span className="capitalize px-6 py-2 bg-[#EEF2FF] text-[#1E42AC] border border-[#CDD6EE] rounded-full text-[14px] font-bold">
                {applicant.recruiterStatus.replace('_', ' ')}
              </span>
              {typeof applicant.profileCompleteness === 'number' && (
                <p className="text-xs text-gray-500">
                  Kelengkapan Profil: <strong className="text-[#0B173D]">{applicant.profileCompleteness}%</strong>
                </p>
              )}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
            <h3 className="font-bold text-[16px] text-[#0B173D] mb-4 border-b border-gray-100 pb-3">
              Tindakan Seleksi
            </h3>
            {renderActionButtons()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApplicantDetail;
