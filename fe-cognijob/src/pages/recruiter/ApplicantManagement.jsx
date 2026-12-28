import React, { useState, useEffect } from "react";
import { Eye, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { fetchJobs } from "../../services/jobServices";

export default function ApplicantManagement() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("Semua");

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const response = await fetchJobs();
        const data = response?.data?.data || [];
        setJobs(data);
      } catch {
        setJobs([]);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const handleViewApplicants = (job) => {
    sessionStorage.setItem("activeJobTitle", job.title || "Daftar Pelamar");
    navigate(`/recruiter/applicants/list/${job.jobId}`);
  };

  const getDisplayStatus = (status) => {
    if (status === "published") return "Aktif";
    if (status === "draft") return "Draft";
    return "Tutup";
  };

  const filteredJobs = jobs.filter((job) => {
    if (activeFilter === "Semua") return true;
    return getDisplayStatus(job.status) === activeFilter;
  });

  const counts = {
    Semua: jobs.length,
    Aktif: jobs.filter((j) => j.status === "published").length,
    Draft: jobs.filter((j) => j.status === "draft").length,
    Tutup: jobs.filter((j) => j.status === "closed").length,
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader2 size={36} className="animate-spin text-[#1E42AC]" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 animate-fade-in relative min-h-screen">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#0B173D]">Applicant Management</h1>
        <p className="text-gray-500 mt-1 text-sm md:text-base">
          Pilih lowongan pekerjaan untuk melihat dan mengevaluasi pelamar secara anonim.
        </p>
      </div>

      <div className="flex gap-6 md:gap-8 border-b border-gray-200 mb-6 overflow-x-auto hide-scrollbar">
        {Object.keys(counts).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveFilter(tab)}
            className={`pb-3 text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
              activeFilter === tab
                ? "border-b-2 border-[#1E42AC] text-[#1E42AC]"
                : "text-gray-400 hover:text-gray-600"
            }`}
          >
            {tab} ({counts[tab]})
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-black/5 shadow-sm overflow-hidden mb-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[600px]">
            <thead className="bg-[#F0EDFA]">
              <tr className="text-[14px] font-bold text-[#0B173D]">
                <th className="px-6 md:px-8 py-5">Pekerjaan</th>
                <th className="px-6 md:px-8 py-5">Status</th>
                <th className="px-6 md:px-8 py-5">Total Pelamar</th>
                <th className="px-6 md:px-8 py-5 text-center">Lihat Pelamar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredJobs.length > 0 ? (
                filteredJobs.map((job) => {
                  const displayStatus = getDisplayStatus(job.status);
                  return (
                    <tr key={job.jobId} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 md:px-8 py-5">
                        <div className="font-bold text-[#0B173D] text-[15px]">
                          {job.title || "(Tanpa Judul)"}
                        </div>
                        <div className="text-xs text-gray-400 mt-0.5">
                          {job.location || "-"} • {job.employmentType || "-"}
                        </div>
                      </td>
                      <td className="px-6 md:px-8 py-5">
                        <span
                          className={`px-4 py-1.5 rounded-lg text-[12px] font-bold text-white shadow-sm ${
                            displayStatus === "Aktif"
                              ? "bg-[#10B981]"
                              : displayStatus === "Draft"
                                ? "bg-[#7B807D]"
                                : "bg-[#F04E4E]"
                          }`}
                        >
                          {displayStatus}
                        </span>
                      </td>
                      <td className="px-6 md:px-8 py-5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#0B173D] text-sm">
                            {job.applicantCount ?? 0} Pelamar
                          </span>
                          {(job.pendingReviewCount ?? 0) > 0 && (
                            <span className="px-2.5 py-0.5 bg-[#FEF3C7] text-[#92400E] rounded-full text-[11px] font-semibold">
                              {job.pendingReviewCount} baru
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 md:px-8 py-5 text-center">
                        <button
                          type="button"
                          onClick={() => handleViewApplicants(job)}
                          className="p-2 hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
                          title="Lihat daftar pelamar"
                        >
                          <Eye size={20} className="text-[#0B173D]" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="4" className="px-8 py-10 text-center text-gray-400 text-sm">
                    Tidak ada data ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
