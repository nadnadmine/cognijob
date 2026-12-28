import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Activity, Check, X, ArrowRight, Loader2, Search, ShieldCheck, Unlock } from 'lucide-react';
import { getJobApplicants, getJobApplicantsSummary } from '../../services/jobServices';

const PIPELINE_STAGES = [
  { key: 'submitted',  label: 'Submitted',  icon: 'S',  color: '#4D5EA0', bg: '#C7DAE6', textColor: '#4D5EA0' },
  { key: 'reviewed',   label: 'Reviewed',   icon: 'R',  color: '#A0459A', bg: '#DBD6F0', textColor: '#A0459A' },
  { key: 'next_stage', label: 'Next Stage', icon: '→',  color: '#6C662F', bg: '#F1E0AD', textColor: '#6C662F' },
  { key: 'accepted',   label: 'Accepted',   icon: '✓',  color: '#328C4A', bg: '#D9ECD6', textColor: '#328C4A' },
  { key: 'rejected',   label: 'Rejected',   icon: '✕',  color: '#942D0D', bg: '#EDAEAE', textColor: '#942D0D' },
];

const FILTER_TABS = ['Semua', 'submitted', 'reviewed', 'next_stage', 'accepted', 'rejected'];

const STATUS_BADGE_MAP = {
  submitted:  { bg: '#C7DAE6', text: '#4D5EA0', label: 'Submitted' },
  reviewed:   { bg: '#DBD6F0', text: '#A0459A', label: 'Reviewed' },
  next_stage: { bg: '#F1E0AD', text: '#6C662F', label: 'Next Stage' },
  accepted:   { bg: '#D9ECD6', text: '#328C4A', label: 'Accepted' },
  rejected:   { bg: '#EDAEAE', text: '#942D0D', label: 'Rejected' },
};

const formatSkillsPreview = (skills) => {
  if (!skills) return 'Belum diisi';
  if (Array.isArray(skills)) return skills.join(', ');
  if (typeof skills === 'string' && skills.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(skills);
      if (Array.isArray(parsed)) return parsed.join(', ');
    } catch {
      return skills;
    }
  }
  return skills;
};

const PipelineCircle = ({ stage, count }) => {
  const isArrow = stage.key === 'next_stage';
  const isCheck = stage.key === 'accepted';
  const isCross = stage.key === 'rejected';

  return (
    <div className="flex flex-col items-center gap-2 flex-1 min-w-[70px]">
      <div
        className="w-11 h-11 md:w-12 md:h-12 rounded-full flex items-center justify-center font-bold text-lg shadow-sm"
        style={{ background: stage.bg, color: stage.textColor, border: `1.5px solid ${stage.color}` }}
      >
        {isArrow && <ArrowRight size={18} />}
        {isCheck && <Check size={18} />}
        {isCross && <X size={18} />}
        {!isArrow && !isCheck && !isCross && stage.icon}
      </div>
      <span className="text-[11px] text-gray-500 font-medium text-center">{stage.label}</span>
      <span className="text-[20px] md:text-[22px] font-bold text-[#0B173D]">{count}</span>
    </div>
  );
};

const ApplicantList = () => {
  const navigate = useNavigate();
  const { jobId } = useParams();

  const [applicants, setApplicants] = useState([]);
  const [stageCounts, setStageCounts] = useState({
    submitted: 0,
    reviewed: 0,
    next_stage: 0,
    accepted: 0,
    rejected: 0,
  });
  const [totalAll, setTotalAll] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('Semua');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [sortOrder, setSortOrder] = useState('desc');

  const fetchApplicantsData = useCallback(async () => {
    if (!jobId) return;
    try {
      setLoading(true);
      const params = {
        limit: 100,
        order: sortOrder,
        ...(activeTab !== 'Semua' ? { status: activeTab } : {}),
        ...(searchKeyword.trim() ? { search: searchKeyword.trim() } : {}),
      };

      const [listRes, summaryRes] = await Promise.all([
        getJobApplicants(jobId, params),
        getJobApplicantsSummary(jobId).catch(() => null),
      ]);

      const data = listRes.data?.data?.applicants || [];
      setApplicants(data);

      if (summaryRes?.data?.success && summaryRes.data.data) {
        setStageCounts(summaryRes.data.data.byStatus || {});
        setTotalAll(summaryRes.data.data.total ?? data.length);
      } else {
        setTotalAll(data.length);
      }
    } catch {
      setApplicants([]);
    } finally {
      setLoading(false);
    }
  }, [jobId, activeTab, searchKeyword, sortOrder]);

  useEffect(() => {
    const debounce = setTimeout(fetchApplicantsData, 250);
    return () => clearTimeout(debounce);
  }, [fetchApplicantsData]);

  return (
    <div className="min-h-screen bg-[#FBFAFF] font-poppins px-4 md:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-[24px] md:text-[28px] font-bold text-[#0B173D]">Daftar Pelamar</h1>
        <p className="text-sm text-gray-500 mt-1">
          Evaluasi pelamar berdasarkan keahlian & pengalaman secara objektif (Anonymous Hiring).
        </p>
      </div>

      {/* Pipeline Summary */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 md:p-6 mb-5 shadow-sm overflow-x-auto">
        <div className="flex items-center gap-2 mb-5">
          <Activity size={18} className="text-[#1E42AC]" />
          <h2 className="font-bold text-[#0B173D] text-[15px]">Pipeline Status</h2>
        </div>
        <div className="flex items-start justify-between gap-2 min-w-[420px]">
          {PIPELINE_STAGES.map((stage, i) => (
            <React.Fragment key={stage.key}>
              <PipelineCircle stage={stage} count={stageCounts[stage.key] ?? 0} />
              {i < PIPELINE_STAGES.length - 1 && (
                <div className="flex-none w-5 h-[2px] bg-gray-200 mt-6 self-start" />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Search & Sort Controls */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center mb-5">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            placeholder="Cari pelamar berdasarkan skill (cth: React, Python)..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#1E42AC]"
          />
        </div>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          className="bg-white border border-[#1E42AC] text-[#1E42AC] font-semibold text-xs rounded-xl px-4 py-2.5 outline-none cursor-pointer"
        >
          <option value="desc">Urutkan: Terbaru Melamar</option>
          <option value="asc">Urutkan: Terlama Melamar</option>
        </select>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex gap-5 mb-4 border-b border-gray-200 overflow-x-auto hide-scrollbar">
        {FILTER_TABS.map((tab) => {
          const label = tab === 'Semua' ? 'Semua' : STATUS_BADGE_MAP[tab]?.label || tab;
          const count = tab === 'Semua' ? totalAll : stageCounts[tab] || 0;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`text-[13px] font-semibold pb-2.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab
                  ? 'text-[#1E42AC] border-[#1E42AC]'
                  : 'text-gray-500 border-transparent hover:text-gray-700'
              }`}
            >
              {label} ({count})
            </button>
          );
        })}
      </div>

      {/* Applicants Table */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="animate-spin text-[#1E42AC]" size={36} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[650px]">
              <thead>
                <tr className="bg-[#F0EDFA] border-b border-gray-100">
                  <th className="px-6 py-4 text-[12px] font-bold text-[#0B173D] uppercase">Pelamar</th>
                  <th className="px-4 py-4 text-[12px] font-bold text-[#0B173D] uppercase">Keahlian Utama</th>
                  <th className="px-4 py-4 text-[12px] font-bold text-[#0B173D] uppercase">Status</th>
                  <th className="px-4 py-4 text-[12px] font-bold text-[#0B173D] uppercase text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {applicants.length > 0 ? (
                  applicants.map((app) => {
                    const badge = STATUS_BADGE_MAP[app.recruiterStatus] || STATUS_BADGE_MAP.submitted;
                    const isMasked = app.isAnonymous && !app.isIdentityRevealed;
                    return (
                      <tr key={app.applicationId} className="hover:bg-gray-50/60">
                        <td className="px-6 py-5">
                          <div className="font-semibold text-[14px] text-[#0B173D]">
                            {app.name || app.candidateAlias || 'Kandidat Anonim'}
                          </div>
                          <div className="flex items-center gap-1.5 mt-1">
                            {isMasked ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B5BAE]">
                                <ShieldCheck size={12} /> Anonim (Blind Screening)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#328C4A]">
                                <Unlock size={12} /> Identitas Terbuka
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-5 text-[13px] text-gray-600 max-w-[260px]">
                          <p className="line-clamp-2">{formatSkillsPreview(app.skills)}</p>
                        </td>
                        <td className="px-4 py-5">
                          <span
                            className="px-3 py-1 rounded-full text-[12px] font-bold"
                            style={{ backgroundColor: badge.bg, color: badge.text }}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-4 py-5 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              sessionStorage.setItem(
                                'activeApplicantAlias',
                                app.name || app.candidateAlias || 'Detail Pelamar'
                              );
                              navigate(`/recruiter/applicant/detail/${app.applicationId}`);
                            }}
                            className="px-5 py-1.5 bg-[#1E42AC] text-white text-[13px] font-semibold rounded-lg hover:bg-[#153285] transition-colors cursor-pointer"
                          >
                            Lihat Detail
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="4" className="px-6 py-10 text-center text-gray-400 text-sm">
                      Belum ada pelamar yang cocok dengan filter ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ApplicantList;
