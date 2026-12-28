import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Loader2, Users } from 'lucide-react';
import { getJobDetail } from '../../services/jobServices';

export default function JobDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDetail = async () => {
      try {
        const response = await getJobDetail(id);
        setJob(response.data?.data || response.data);
      } catch {
        setJob(null);
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader2 size={36} className="animate-spin text-[#1E42AC]" />
      </div>
    );
  }

  if (!job) return <div className="p-10 text-center text-gray-500">Data lowongan tidak ditemukan.</div>;

  const skillsList = job.skills
    ? String(job.skills).split(',').map((s) => s.trim()).filter(Boolean)
    : [];

  return (
    <div className="w-full flex flex-col min-h-screen pb-10 animate-fade-in">
      <div className="w-full max-w-[1000px] mx-auto px-4 md:px-8 pt-8">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#0B173D]">Informasi Lowongan Pekerjaan</h1>
            <p className="text-[14px] md:text-[15px] text-[#0B173D]/80 mt-1">
              Lihat detail informasi lowongan yang telah kamu buat.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              sessionStorage.setItem('activeJobTitle', job.title || 'Daftar Pelamar');
              navigate(`/recruiter/applicants/list/${id}`);
            }}
            className="px-5 py-2.5 bg-[#1E42AC] text-white rounded-xl text-sm font-semibold hover:bg-[#153285] transition-colors flex items-center gap-2 w-fit cursor-pointer"
          >
            <Users size={16} /> Lihat Pelamar ({job.applicantCount ?? 0})
          </button>
        </div>

        <div className="bg-white rounded-[20px] p-6 md:p-8 shadow-sm border border-black/5 mb-8">
          <h2 className="text-[20px] md:text-[22px] font-bold text-[#0B173D] mb-1">{job.title}</h2>
          <p className="text-sm text-gray-400 font-medium mb-6">
            {job.location} • {job.employmentType} {job.level ? `• ${job.level}` : ''}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-y-5 gap-x-8 mb-8 border-b border-gray-100 pb-8">
            <div>
              <p className="text-xs font-medium text-gray-400 mb-1">Lokasi</p>
              <p className="text-[15px] font-bold text-[#0B173D]">{job.location || '-'}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-400 mb-1">Tipe Pekerjaan</p>
              <p className="text-[15px] font-bold text-[#0B173D]">{job.employmentType || '-'}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-400 mb-1">Kategori / Level</p>
              <p className="text-[15px] font-bold text-[#0B173D]">
                {job.category || '-'} {job.level ? `/ ${job.level}` : ''}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-400 mb-1">Rentang Gaji</p>
              <p className="text-[15px] font-bold text-[#0B173D]">
                {job.salaryRange || 'Dirahasiakan'}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-400 mb-1">Batas Lamaran</p>
              <p className="text-[15px] font-bold text-[#0B173D]">
                {job.expiresAt
                  ? new Date(job.expiresAt).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })
                  : 'Tidak dibatasi'}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-400 mb-1">Status</p>
              <p
                className={`text-[15px] font-bold capitalize ${
                  job.status === 'published'
                    ? 'text-[#10B981]'
                    : job.status === 'draft'
                      ? 'text-[#7B807D]'
                      : 'text-[#F04E4E]'
                }`}
              >
                {job.status === 'published' ? 'Aktif' : job.status === 'draft' ? 'Draft' : 'Tutup'}
              </p>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <p className="text-xs font-medium text-gray-400 mb-2">Deskripsi Pekerjaan</p>
              <p className="text-[14px] text-[#0B173D]/80 text-justify whitespace-pre-line">
                {job.description || '-'}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-gray-400 mb-2">Requirements</p>
              <p className="text-[14px] text-[#0B173D]/80 text-justify whitespace-pre-line">
                {job.requirements || '-'}
              </p>
            </div>

            {skillsList.length > 0 && (
              <div>
                <p className="text-xs font-medium text-gray-400 mb-2">Skill Utama</p>
                <div className="flex flex-wrap gap-2">
                  {skillsList.map((s, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 bg-[#EAECF9] text-[#1E42AC] rounded-full text-xs font-semibold"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {job.benefits && (
              <div>
                <p className="text-xs font-medium text-gray-400 mb-2">Benefit Perusahaan</p>
                <p className="text-[14px] text-[#0B173D]/80 text-justify whitespace-pre-line">
                  {job.benefits}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-4 mt-8">
          <button
            type="button"
            onClick={() => navigate('/recruiter/jobs')}
            className="px-8 py-2 rounded-lg border border-[#1E42AC] text-[#1E42AC] font-bold bg-white hover:bg-[#1E42AC] hover:text-white transition-all cursor-pointer"
          >
            Kembali
          </button>
          <button
            type="button"
            onClick={() => navigate(`/recruiter/edit-job/${id}`)}
            className="px-8 py-2 rounded-lg bg-[#1E42AC] text-white font-bold hover:bg-[#153285] transition-all cursor-pointer"
          >
            Edit Lowongan
          </button>
        </div>
      </div>
    </div>
  );
}
