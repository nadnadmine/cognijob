import React, { useState, useEffect } from 'react';
import { Eye, Edit3, Trash2, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { fetchJobs, deleteJob } from '../../services/jobServices';

export default function Jobs() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('Semua');
  const [jobData, setJobData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);

  useEffect(() => {
    const loadJobs = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await fetchJobs();
        setJobData(res.data?.data || []);
      } catch {
        setError('Gagal memuat daftar lowongan.');
      } finally {
        setLoading(false);
      }
    };
    loadJobs();
  }, []);

  const confirmDelete = async () => {
    if (!selectedJob) return;
    setDeleting(true);
    try {
      await deleteJob(selectedJob.jobId);
      setJobData((prev) => prev.filter((j) => j.jobId !== selectedJob.jobId));
      setIsModalOpen(false);
      setSelectedJob(null);
    } catch {
      setError('Gagal menghapus lowongan. Silakan coba lagi.');
    } finally {
      setDeleting(false);
    }
  };

  const getDisplayStatus = (status) => {
    if (status === 'published') return 'Aktif';
    if (status === 'draft') return 'Draft';
    return 'Tutup';
  };

  const filteredData =
    activeTab === 'Semua'
      ? jobData
      : jobData.filter((job) => getDisplayStatus(job.status) === activeTab);

  return (
    <div className="p-4 md:p-8 animate-fade-in relative min-h-screen">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#0B173D]">Job Management</h1>
        <p className="text-gray-500 mt-1 text-sm md:text-base">
          Kelola semua lowongan yang aktif, masih dalam draft, dan sudah berakhir.
        </p>
      </div>

      {error && (
        <div className="mb-5 bg-[#FEE2E2] text-[#B91C1C] px-4 py-3 rounded-xl text-sm font-medium">
          {error}
        </div>
      )}

      <div className="flex gap-6 md:gap-8 border-b border-gray-200 mb-6 overflow-x-auto hide-scrollbar">
        {['Semua', 'Aktif', 'Draft', 'Tutup'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`pb-3 text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === tab
                ? 'border-b-2 border-[#1E42AC] text-[#1E42AC]'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            {tab} (
            {tab === 'Semua'
              ? jobData.length
              : jobData.filter((j) => getDisplayStatus(j.status) === tab).length}
            )
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-black/5 shadow-sm overflow-hidden mb-6">
        {loading ? (
          <div className="p-10 flex justify-center items-center gap-2 text-gray-500">
            <Loader2 size={20} className="animate-spin text-[#1E42AC]" /> Memuat data...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[600px]">
              <thead className="bg-[#F0EDFA]">
                <tr className="text-[14px] font-bold text-[#0B173D]">
                  <th className="px-6 md:px-8 py-5">Pekerjaan</th>
                  <th className="px-6 md:px-8 py-5">Status</th>
                  <th className="px-6 md:px-8 py-5">Pelamar</th>
                  <th className="px-6 md:px-8 py-5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredData.length > 0 ? (
                  filteredData.map((job) => (
                    <tr key={job.jobId} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 md:px-8 py-5">
                        <div className="font-bold text-[#0B173D] text-[15px]">
                          {job.title || '(Tanpa Judul)'}
                        </div>
                        <div className="text-xs text-gray-400 mt-0.5">
                          {job.location || '-'} • {job.employmentType || '-'}
                        </div>
                      </td>
                      <td className="px-6 md:px-8 py-5">
                        <span
                          className={`px-4 py-1.5 rounded-lg text-[12px] font-bold text-white shadow-sm ${
                            getDisplayStatus(job.status) === 'Aktif'
                              ? 'bg-[#10B981]'
                              : getDisplayStatus(job.status) === 'Draft'
                                ? 'bg-[#7B807D]'
                                : 'bg-[#F04E4E]'
                          }`}
                        >
                          {getDisplayStatus(job.status)}
                        </span>
                      </td>
                      <td className="px-6 md:px-8 py-5">
                        <button
                          type="button"
                          onClick={() => {
                            sessionStorage.setItem('activeJobTitle', job.title || 'Daftar Pelamar');
                            navigate(`/recruiter/applicants/list/${job.jobId}`);
                          }}
                          className="font-semibold text-[#1E42AC] hover:underline text-sm cursor-pointer"
                        >
                          {job.applicantCount ?? 0} Pelamar
                        </button>
                      </td>
                      <td className="px-6 md:px-8 py-5">
                        <div className="flex justify-center gap-3">
                          <button
                            type="button"
                            onClick={() => navigate(`/recruiter/jobs/job/${job.jobId}`)}
                            className="p-1.5 hover:bg-gray-100 rounded transition-colors cursor-pointer"
                            title="Lihat detail"
                          >
                            <Eye size={19} className="text-[#0B173D]" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/recruiter/edit-job/${job.jobId}`, { state: { job } })
                            }
                            className="p-1.5 hover:bg-gray-100 rounded transition-colors cursor-pointer"
                            title="Edit lowongan"
                          >
                            <Edit3 size={19} className="text-[#0B173D]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedJob(job);
                              setIsModalOpen(true);
                            }}
                            className="p-1.5 hover:bg-red-50 rounded transition-colors cursor-pointer"
                            title="Hapus lowongan"
                          >
                            <Trash2 size={19} className="text-[#EF4444]" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="px-8 py-12 text-center text-gray-400 text-sm">
                      Belum ada lowongan pada kategori ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL HAPUS */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[99] flex items-center justify-center bg-black/40 backdrop-blur-[2px] px-4">
          <div className="bg-white w-full max-w-[450px] rounded-[24px] p-8 shadow-2xl flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-[#FEE2E2] rounded-full flex items-center justify-center mb-6">
              <div className="w-12 h-12 bg-[#EF4444] rounded-full flex items-center justify-center text-white font-bold text-3xl">
                !
              </div>
            </div>
            <h2 className="text-[18px] font-bold text-[#0B173D] mb-2">Hapus lowongan ini?</h2>
            <p className="text-[14px] text-[#000000] mb-4">
              Kamu akan menghapus lowongan berikut secara permanen:
            </p>
            <div className="w-full bg-[#FEE2E2]/50 border border-[#FCA5A5]/30 rounded-xl py-3 px-4 mb-5">
              <h3 className="text-[#B91C1C] font-bold text-[14px]">{selectedJob?.title}</h3>
            </div>
            <p className="text-[12px] text-[#B4B2A9] mb-7 text-justify">
              Tindakan ini tidak dapat dibatalkan. Semua data terkait lowongan pekerjaan ini akan terhapus secara permanen.
            </p>
            <div className="flex w-full gap-4">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setIsModalOpen(false)}
                className="flex-1 py-3 border border-gray-300 rounded-xl text-[14px] font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="flex-1 py-3 bg-[#B91C1C] text-white rounded-xl text-[14px] font-bold disabled:opacity-60 cursor-pointer"
              >
                {deleting ? 'Menghapus...' : 'Hapus Lowongan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
