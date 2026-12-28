import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { fetchJobs, fetchJobsSummary } from '../../services/jobServices';

export default function DashboardOverview() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState([]);
  const [summary, setSummary] = useState({
    totalJobs: 0,
    activeJobs: 0,
    totalApplicants: 0,
    pendingReviews: 0,
    totalAccepted: 0,
    pipeline: {
      submitted: 0,
      reviewed: 0,
      nextStage: 0,
      accepted: 0,
      rejected: 0,
    },
  });
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        const [jobsRes, summaryRes] = await Promise.all([
          fetchJobs(),
          fetchJobsSummary().catch(() => null),
        ]);

        const allJobs = jobsRes?.data?.data || [];
        const activeOnly = allJobs.filter(
          (j) => j.status && j.status.toLowerCase() === 'published'
        );
        const sortedJobs = [...activeOnly].sort(
          (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
        );
        setJobs(sortedJobs.slice(0, 5));

        if (summaryRes?.data?.success && summaryRes.data.data) {
          setSummary(summaryRes.data.data);
        } else {
          setSummary((prev) => ({ ...prev, activeJobs: activeOnly.length }));
        }
      } catch {
        setError('Gagal memuat data dashboard. Silakan coba lagi.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="w-full min-h-[70vh] flex flex-col items-center justify-center bg-[#FBFAFF]">
        <Loader2 size={36} className="animate-spin text-[#1E42AC]" />
        <p className="mt-3 text-sm font-semibold text-[#1E42AC]">Memuat dashboard...</p>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col min-h-screen pb-10 animate-fade-in">
      <div className="w-full max-w-[1000px] mx-auto px-4 md:px-8 pt-8">
        {error && (
          <div className="mb-6 bg-[#FEE2E2] text-[#B91C1C] px-4 py-3 rounded-xl text-sm font-medium">
            {error}
          </div>
        )}

        {/* SECTION 1: OVERVIEW */}
        <div className="bg-[#CFD6F0]/40 rounded-[16px] p-5 md:p-6 mb-6 relative border border-black/5">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 mb-5">
            <div>
              <h2 className="text-[20px] md:text-[22px] font-bold text-[#0B173D] leading-tight">
                Overview
              </h2>
              <p className="text-[13px] md:text-[14px] text-[#000000]/70 mt-1">
                Ringkasan aktivitas rekrutmen perusahaan Anda
              </p>
            </div>
            <div className="bg-[#ECEDF1] border border-black/10 px-4 py-1.5 rounded-[8px] text-[12px] md:text-[13px] font-medium text-[#000000] w-fit">
              {new Date().toLocaleDateString('id-ID', {
                weekday: 'long',
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total lowongan aktif" value={summary.activeJobs ?? 0} />
            <StatCard label="Total pelamar" value={summary.totalApplicants ?? 0} />
            <StatCard label="Perlu direview" value={summary.pendingReviews ?? 0} />
            <StatCard label="Total diterima" value={summary.totalAccepted ?? 0} />
          </div>
        </div>

        {/* SECTION 2: PIPELINE STATUS */}
        <div className="bg-[#E6CCEF]/40 rounded-[16px] p-5 md:p-6 mb-6 border border-black/5">
          <div className="mb-5">
            <h2 className="text-[20px] md:text-[22px] font-bold text-[#0B173D] leading-tight">
              Pipeline Status
            </h2>
            <p className="text-[13px] md:text-[14px] text-[#000000]/70 mt-1">
              Distribusi status seluruh kandidat perusahaan
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <StatCard label="Lamaran Masuk" value={summary.pipeline?.submitted ?? 0} />
            <StatCard label="Telah Direview" value={summary.pipeline?.reviewed ?? 0} />
            <StatCard label="Next Stage" value={summary.pipeline?.nextStage ?? 0} />
            <StatCard label="Diterima" value={summary.pipeline?.accepted ?? 0} />
            <StatCard label="Ditolak" value={summary.pipeline?.rejected ?? 0} />
          </div>
        </div>

        {/* SECTION 3: JOB TERBARU */}
        <div className="bg-[#DFD9F3]/40 rounded-[16px] p-5 md:p-6 mt-6 border border-black/5">
          <div className="mb-5">
            <h2 className="text-[20px] md:text-[22px] font-bold text-[#0B173D] leading-tight">
              Job Terbaru
            </h2>
            <p className="text-[13px] md:text-[14px] text-[#000000]/70 mt-1">
              Postingan job yang sedang aktif
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {jobs.length > 0 ? (
              jobs.map((job) => (
                <div
                  key={job.jobId || job.id}
                  className="bg-white shadow-sm border border-black/5 px-5 md:px-6 py-4 rounded-[12px] flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-3 h-3 rounded-full shrink-0 bg-[#00D06C]" />
                    <div className="flex flex-col min-w-0">
                      <h4 className="font-bold text-[15px] md:text-[16px] text-[#0B173D] truncate">
                        {job.title}
                      </h4>
                      <p className="text-[13px] text-gray-600 font-medium mt-0.5">
                        {job.location} • {job.employmentType || 'Full-time'} •{' '}
                        <span className="text-[#1E42AC] font-semibold">
                          {job.applicantCount ?? 0} Pelamar
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="border border-[#00D06C] text-[#00D06C] px-4 py-1.5 rounded-full text-[12px] font-semibold bg-white">
                      Aktif
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/recruiter/jobs/job/${job.jobId || job.id}`)}
                      className="bg-[#1E42AC] text-white px-5 py-1.5 rounded-full text-[13px] font-semibold hover:bg-[#153285] transition-colors cursor-pointer"
                    >
                      Buka
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-sm">Tidak ada lowongan aktif saat ini.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="bg-[#DFD9F3] p-4 rounded-[12px] flex flex-col justify-between h-[105px]">
      <p className="text-[12px] md:text-[13px] text-[#000000]/80 leading-snug font-medium">
        {label}
      </p>
      <h3 className="text-[26px] md:text-[28px] font-bold text-[#0B173D]">{value}</h3>
    </div>
  );
}
