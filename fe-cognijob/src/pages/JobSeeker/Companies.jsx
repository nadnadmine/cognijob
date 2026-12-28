import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  ChevronDown,
  ChevronLeft,
  Globe,
  Users,
  Calendar,
  Mail,
  Loader2,
  Star,
  Check,
} from 'lucide-react';
import {
  fetchCompanies,
  getPublicCompanyDetail,
  getFollowStatus,
  followCompany,
  unfollowCompany,
  getCompanyRatings,
  submitCompanyRating,
} from '../../services/companyServices';
import { getToken, getUser } from '../../utils/storage';

export default function Companies({ isPublic = false }) {
  const { companyId: urlCompanyId } = useParams();
  const navigate = useNavigate();

  const token = getToken();
  const user = getUser();
  const isJobSeekerAuth = Boolean(
    !isPublic && token && (user?.role === 'job_seeker' || user?.role === 'jobseeker')
  );

  const [companies, setCompanies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedCompanyId, setSelectedCompanyId] = useState(urlCompanyId || null);
  const [detailData, setDetailData] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Follow state
  const [isFollowing, setIsFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [followLoading, setFollowLoading] = useState(false);

  // Ratings state
  const [ratingsData, setRatingsData] = useState({ averageRating: null, totalRatings: 0, ratings: [] });
  const [ratingScore, setRatingScore] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [ratingSubmitting, setRatingSubmitting] = useState(false);
  const [ratingFeedback, setRatingFeedback] = useState({ type: '', text: '' });

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIndustry, setSelectedIndustry] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [showAllCompanies, setShowAllCompanies] = useState(false);

  useEffect(() => {
    setSelectedCompanyId(urlCompanyId || null);
  }, [urlCompanyId]);

  useEffect(() => {
    const getCompaniesData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetchCompanies({ limit: 100 });
        const companyList = response.data?.data?.companies || response.data?.data || [];

        if (Array.isArray(companyList)) {
          const formattedData = companyList.map((comp) => {
            let sizeLabel = 'Informasi belum tersedia';
            const empCount = comp.employeeCount || comp.size;
            if (empCount) {
              sizeLabel = String(empCount).toLowerCase().includes('karyawan')
                ? empCount
                : `${empCount} Karyawan`;
            }

            return {
              id: comp.companyId || comp.id,
              name: comp.companyName || 'Perusahaan Tidak Bernama',
              logoUrl: comp.logoUrl || null,
              industry: comp.industry || 'Lainnya',
              location: comp.location || 'Tidak diketahui',
              initials: comp.companyName ? comp.companyName.substring(0, 2).toUpperCase() : 'NA',
              size: sizeLabel,
              jobs: Number(comp.activeJobsCount ?? comp.jobsCount ?? 0),
              avgRating: comp.avgRating ?? null,
              followerCount: Number(comp.followerCount ?? 0),
            };
          });
          setCompanies(formattedData);
        }
      } catch {
        setError('Gagal memuat data perusahaan. Silakan coba lagi nanti.');
      } finally {
        setIsLoading(false);
      }
    };

    getCompaniesData();
  }, []);

  const loadCompanyDetail = useCallback(
    async (compId) => {
      setLoadingDetail(true);
      setRatingFeedback({ type: '', text: '' });
      try {
        const requests = [
          getPublicCompanyDetail(compId),
          getCompanyRatings(compId).catch(() => null),
        ];
        if (isJobSeekerAuth) {
          requests.push(getFollowStatus(compId).catch(() => null));
        }

        const [detailRes, ratingRes, followRes] = await Promise.all(requests);
        const d = detailRes.data?.data;
        if (d) {
          setDetailData(d);
          setFollowerCount(Number(d.followerCount ?? 0));
        }

        if (ratingRes?.data?.success) {
          setRatingsData(ratingRes.data.data);
        } else {
          setRatingsData({ averageRating: null, totalRatings: 0, ratings: [] });
        }

        if (followRes?.data?.success) {
          setIsFollowing(Boolean(followRes.data.data?.isFollowing));
          setFollowerCount(Number(followRes.data.data?.followerCount ?? d?.followerCount ?? 0));
        } else {
          setIsFollowing(false);
        }
      } catch {
        setDetailData(null);
      } finally {
        setLoadingDetail(false);
      }
    },
    [isJobSeekerAuth]
  );

  useEffect(() => {
    if (selectedCompanyId) {
      loadCompanyDetail(selectedCompanyId);
    } else {
      setDetailData(null);
    }
  }, [selectedCompanyId, loadCompanyDetail]);

  const handleOpenDetail = (comp) => {
    if (isPublic) {
      navigate(`/companies/${comp.id}`, { state: { companyName: comp.name } });
    } else {
      navigate(`/jobseeker/companies/${comp.id}`, { state: { companyName: comp.name } });
    }
  };

  const handleBackToList = () => {
    setSelectedCompanyId(null);
    navigate(isPublic ? '/companies' : '/jobseeker/companies');
  };

  const handleToggleFollow = async () => {
    if (!isJobSeekerAuth) {
      navigate('/login');
      return;
    }
    if (!selectedCompanyId) return;

    setFollowLoading(true);
    try {
      if (isFollowing) {
        const res = await unfollowCompany(selectedCompanyId);
        setIsFollowing(false);
        setFollowerCount(Number(res.data?.data?.followerCount ?? Math.max(0, followerCount - 1)));
      } else {
        const res = await followCompany(selectedCompanyId);
        setIsFollowing(true);
        setFollowerCount(Number(res.data?.data?.followerCount ?? followerCount + 1));
      }
    } catch {
      // ignore
    } finally {
      setFollowLoading(false);
    }
  };

  const handleSubmitRating = async (e) => {
    e.preventDefault();
    if (!isJobSeekerAuth) {
      navigate('/login');
      return;
    }
    setRatingSubmitting(true);
    setRatingFeedback({ type: '', text: '' });
    try {
      await submitCompanyRating({
        companyId: selectedCompanyId,
        ratingScore,
        review: reviewText.trim() || undefined,
      });
      setReviewText('');
      setRatingFeedback({ type: 'success', text: 'Ulasan anonim kamu berhasil dikirim!' });
      const refreshed = await getCompanyRatings(selectedCompanyId);
      if (refreshed.data?.success) {
        setRatingsData(refreshed.data.data);
      }
    } catch (err) {
      setRatingFeedback({
        type: 'error',
        text:
          err?.response?.data?.message ||
          'Hanya pelamar yang pernah melamar di perusahaan ini yang dapat memberikan ulasan (maks. 1 ulasan).',
      });
    } finally {
      setRatingSubmitting(false);
    }
  };

  const industries = [...new Set(companies.map((c) => c.industry))].filter(Boolean);
  const locations = [...new Set(companies.map((c) => c.location))].filter(Boolean);
  const sizes = [...new Set(companies.map((c) => c.size))].filter(
    (sz) => sz !== 'Informasi belum tersedia'
  );

  const filteredCompanies = companies.filter((company) => {
    const matchSearch = company.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchIndustry = selectedIndustry === '' ? true : company.industry === selectedIndustry;
    const matchLocation = selectedLocation === '' ? true : company.location === selectedLocation;
    const matchSize = selectedSize === '' ? true : company.size === selectedSize;
    return matchSearch && matchIndustry && matchLocation && matchSize;
  });

  const displayedCompanies = showAllCompanies ? filteredCompanies : filteredCompanies.slice(0, 6);

  if (isLoading && !selectedCompanyId) {
    return (
      <div className="w-full flex flex-col min-h-[70vh] items-center justify-center bg-[#FBFAFF]">
        <Loader2 className="animate-spin text-[#1E42AC]" size={40} />
        <p className="mt-4 text-[#1E42AC] font-semibold">Memuat daftar perusahaan...</p>
      </div>
    );
  }

  if (error && !selectedCompanyId) {
    return (
      <div className="w-full flex flex-col min-h-[70vh] items-center justify-center bg-[#FBFAFF] px-4">
        <div className="bg-red-100 p-4 rounded-xl text-red-600 font-semibold mb-4">{error}</div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-5 py-2 bg-[#1E42AC] text-white font-bold rounded-lg shadow-md hover:bg-[#112664] cursor-pointer text-sm"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  // ==========================================
  // VIEW 1: DAFTAR PERUSAHAAN
  // ==========================================
  if (!selectedCompanyId) {
    return (
      <div className="w-full flex flex-col min-h-screen pb-10 animate-fade-in bg-[#FBFAFF] font-['Poppins']">
        <div className="w-full max-w-[1000px] mx-auto px-4 md:px-8 pt-8">
          {isPublic && (
            <div className="text-center mb-6">
              <h1 className="text-[24px] md:text-[28px] font-bold text-[#0B173D]">
                Transparansi <span className="italic text-[#1E42AC]">Perusahaan</span>
              </h1>
              <p className="text-[13px] md:text-[14px] text-gray-500 mt-1">
                Kenali budaya kerja, lowongan aktif, serta rating lingkungan kerja secara objektif.
              </p>
            </div>
          )}

          {/* SEARCH BAR */}
          <div className="relative w-full max-w-[550px] mx-auto mb-6">
            <div className="absolute left-4 top-1/2 -translate-y-1/2">
              <Search size={18} className="text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Temukan perusahaan...."
              className="w-full h-[45px] pl-12 pr-4 rounded-xl bg-white border border-gray-300 shadow-sm focus:outline-none focus:ring-1 focus:ring-[#1E42AC] text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* FILTER SECTION */}
          <div className="text-center mb-10">
            <p className="font-bold text-[15px] mb-3 text-[#0B173D]">Filter Berdasarkan:</p>
            <div className="flex justify-center gap-3 flex-wrap">
              <div className="relative w-[170px]">
                <select
                  className="w-full h-[36px] appearance-none bg-white border border-[#1E42AC] text-[#1E42AC] font-semibold text-[13px] rounded-full shadow-sm px-4 focus:outline-none cursor-pointer truncate pr-8"
                  value={selectedIndustry}
                  onChange={(e) => setSelectedIndustry(e.target.value)}
                >
                  <option value="">Semua Industri</option>
                  {industries.map((ind) => (
                    <option key={ind} value={ind}>{ind}</option>
                  ))}
                </select>
                <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#1E42AC]" />
              </div>

              <div className="relative w-[170px]">
                <select
                  className="w-full h-[36px] appearance-none bg-white border border-[#1E42AC] text-[#1E42AC] font-semibold text-[13px] rounded-full shadow-sm px-4 focus:outline-none cursor-pointer truncate pr-8"
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                >
                  <option value="">Semua Lokasi</option>
                  {locations.map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
                <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#1E42AC]" />
              </div>

              <div className="relative w-[170px]">
                <select
                  className="w-full h-[36px] appearance-none bg-white border border-[#1E42AC] text-[#1E42AC] font-semibold text-[13px] rounded-full shadow-sm px-4 focus:outline-none cursor-pointer truncate pr-8"
                  value={selectedSize}
                  onChange={(e) => setSelectedSize(e.target.value)}
                >
                  <option value="">Semua Ukuran</option>
                  {sizes.map((sz) => (
                    <option key={sz} value={sz}>{sz}</option>
                  ))}
                </select>
                <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#1E42AC]" />
              </div>
            </div>
          </div>

          <div className="flex justify-between items-end mb-4">
            <h2 className="font-bold text-[18px] text-[#0B173D]">
              {filteredCompanies.length > 0 ? 'Perusahaan Terdaftar' : 'Perusahaan Tidak Ditemukan'}
            </h2>
            {searchTerm || selectedIndustry || selectedLocation || selectedSize ? (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedIndustry('');
                  setSelectedLocation('');
                  setSelectedSize('');
                }}
                className="text-red-500 text-[13px] font-semibold underline cursor-pointer"
              >
                Reset Filter
              </button>
            ) : (
              filteredCompanies.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllCompanies(!showAllCompanies)}
                  className="text-[#1E42AC] text-[13px] font-semibold underline cursor-pointer"
                >
                  {showAllCompanies ? 'Sembunyikan' : 'Lihat Semua'}
                </button>
              )
            )}
          </div>

          {filteredCompanies.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayedCompanies.map((company) => (
                <div
                  key={company.id}
                  className="bg-white border-2 border-[#CDD6EE] rounded-[20px] p-5 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow"
                >
                  <div>
                    <div className="flex justify-between items-start mb-4">
                      {company.logoUrl ? (
                        <img
                          src={company.logoUrl}
                          alt={company.name}
                          className="w-12 h-12 rounded-xl object-cover border border-black/10 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-[#112664] rounded-xl flex items-center justify-center text-white font-bold text-xl shrink-0">
                          {company.initials}
                        </div>
                      )}
                      <div className="px-3 py-1 bg-[#CFD6F0] rounded-full flex items-center justify-center max-w-[130px]">
                        <span className="text-[10px] font-semibold text-[#0B173D] truncate">
                          {company.industry}
                        </span>
                      </div>
                    </div>

                    <h3 className="font-bold text-[14px] text-[#0B173D] leading-tight mb-1">
                      {company.name}
                    </h3>

                    <div className="flex flex-col gap-1 mt-2">
                      <div className="flex items-center gap-1.5 text-gray-400 text-[11px] font-medium">
                        <MapPin size={12} className="shrink-0 text-[#1E42AC]" />
                        <span className="truncate">{company.location}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-gray-400 text-[11px] font-semibold">
                        <Users size={12} className="shrink-0 text-[#1E42AC]" />
                        <span className="truncate">{company.size}</span>
                      </div>
                      {company.avgRating && (
                        <div className="flex items-center gap-1 text-[11px] font-semibold text-[#0B173D]">
                          <Star size={12} className="text-[#FACC15]" fill="#FACC15" />
                          <span>{Number(company.avgRating).toFixed(1)} / 5</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 flex justify-between items-center">
                    <span className="text-gray-400 text-[11px] font-bold">
                      {company.jobs} Lowongan Aktif
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenDetail(company)}
                      className="border border-[#1E42AC] text-[#1E42AC] px-4 py-1 rounded-lg shadow-sm text-[12px] font-bold hover:bg-[#1E42AC] hover:text-white transition-all cursor-pointer"
                    >
                      Lihat detail
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 bg-white border-2 border-dashed border-[#CDD6EE] rounded-[20px]">
              <p className="text-[13px] text-gray-500">
                Silakan ubah kata kunci atau filter untuk menemukan perusahaan.
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW 2: DETAIL PERUSAHAAN + RATING
  // ==========================================
  if (loadingDetail) {
    return (
      <div className="w-full flex flex-col min-h-[70vh] items-center justify-center bg-[#FBFAFF]">
        <Loader2 className="animate-spin text-[#1E42AC]" size={36} />
        <p className="mt-3 text-[#1E42AC] font-semibold text-sm">Memuat profil perusahaan...</p>
      </div>
    );
  }

  if (!detailData) {
    return (
      <div className="w-full flex flex-col min-h-[70vh] items-center justify-center bg-[#FBFAFF] px-4">
        <p className="text-red-500 font-semibold mb-4">Perusahaan tidak ditemukan.</p>
        <button
          type="button"
          onClick={handleBackToList}
          className="px-5 py-2 bg-[#1E42AC] text-white rounded-lg font-semibold text-sm cursor-pointer"
        >
          Kembali ke Daftar Perusahaan
        </button>
      </div>
    );
  }

  const initials = (detailData.companyName || 'CO').substring(0, 2).toUpperCase();
  const foundedYear = detailData.foundedAt ? new Date(detailData.foundedAt).getFullYear() : '-';

  return (
    <div className="w-full flex flex-col min-h-screen pb-10 animate-fade-in bg-[#FBFAFF] font-['Poppins']">
      <div className="w-full max-w-[1000px] mx-auto px-4 md:px-8 pt-8">
        <button
          type="button"
          onClick={handleBackToList}
          className="text-[#1E42AC] font-semibold text-[13px] flex items-center gap-1 mb-4 hover:underline cursor-pointer"
        >
          <ChevronLeft size={16} /> Kembali ke Daftar Perusahaan
        </button>

        {/* Header Banner */}
        <div className="bg-white border-2 border-[#CDD6EE] rounded-[20px] shadow-sm mb-6 relative overflow-hidden">
          <div
            className="w-full h-[110px]"
            style={{
              background: 'linear-gradient(135deg, #0B173D 0%, #1E42AC 55%, #6B5BAE 100%)',
            }}
          />

          <div className="px-6 md:px-8 pb-6 flex flex-col sm:flex-row sm:items-end gap-4 -mt-10 relative">
            <div className="w-[80px] h-[80px] bg-white border-[3px] border-white rounded-xl flex items-center justify-center text-[#112664] text-[24px] font-bold shadow-md shrink-0 overflow-hidden">
              {detailData.logoUrl ? (
                <img src={detailData.logoUrl} alt={detailData.companyName} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-[#112664] text-white flex items-center justify-center">
                  {initials}
                </div>
              )}
            </div>

            <div className="flex-1 flex flex-col sm:flex-row sm:justify-between sm:items-end gap-3 pb-1">
              <div>
                <h1 className="text-[20px] font-bold text-[#0B173D] leading-tight">
                  {detailData.companyName}
                </h1>
                <div className="flex flex-wrap items-center gap-3 mt-1 text-gray-500 text-[12px] font-medium">
                  <span className="flex items-center gap-1">
                    <MapPin size={14} className="text-[#1E42AC]" /> {detailData.location || 'Indonesia'}
                  </span>
                  <span>• {followerCount} Pengikut</span>
                  {ratingsData.averageRating && (
                    <span className="flex items-center gap-1 text-[#0B173D] font-semibold">
                      <Star size={13} className="text-[#FACC15]" fill="#FACC15" />
                      {Number(ratingsData.averageRating).toFixed(1)} ({ratingsData.totalRatings} ulasan)
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {detailData.industry && (
                  <span className="px-4 py-1.5 bg-[#CFD6F0] rounded-full text-[11px] font-semibold text-[#0B173D]">
                    {detailData.industry}
                  </span>
                )}
                {detailData.workplaceTag && (
                  <span className="px-4 py-1.5 bg-[#EBE8F2] rounded-full text-[11px] font-semibold text-[#6B5BAE]">
                    {detailData.workplaceTag}
                  </span>
                )}
                <button
                  type="button"
                  disabled={followLoading}
                  onClick={handleToggleFollow}
                  className={`px-5 py-1.5 rounded-full text-[12px] font-bold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer ${
                    isFollowing
                      ? 'bg-[#1E42AC] text-white border border-[#1E42AC] hover:bg-[#153285]'
                      : 'bg-white border border-[#1E42AC] text-[#1E42AC] hover:bg-[#1E42AC] hover:text-white'
                  }`}
                >
                  {isFollowing && <Check size={14} />}
                  {isFollowing ? 'Mengikuti' : 'Ikuti'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            {/* Tentang Perusahaan */}
            <div>
              <h3 className="font-bold text-[15px] text-[#1E42AC] mb-2">Tentang Perusahaan</h3>
              <div className="bg-white border-2 border-[#CDD6EE] rounded-[20px] p-5 shadow-sm">
                <p className="text-[13px] text-gray-600 leading-relaxed text-justify whitespace-pre-line">
                  {detailData.description || 'Belum ada deskripsi untuk perusahaan ini.'}
                </p>
              </div>
            </div>

            {/* Lowongan Terbaru */}
            <div>
              <h3 className="font-bold text-[15px] text-[#1E42AC] mb-2">
                Lowongan Aktif ({detailData.recentJobs?.length || 0})
              </h3>
              <div className="space-y-3">
                {detailData.recentJobs && detailData.recentJobs.length > 0 ? (
                  detailData.recentJobs.map((job) => (
                    <div
                      key={job.jobId}
                      className="bg-white border-2 border-[#CDD6EE] rounded-[20px] p-4 shadow-sm flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3"
                    >
                      <div>
                        <h4 className="font-bold text-[14px] text-[#0B173D]">{job.title}</h4>
                        <p className="text-gray-400 text-[12px] font-medium mt-0.5">
                          {job.employmentType || 'Full-time'} • {job.location || '-'}
                          {job.salaryRange ? ` • ${job.salaryRange}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            isPublic ? `/jobs/${job.jobId}` : `/jobseeker/joblisting/${job.jobId}`,
                            { state: { jobTitle: job.title } }
                          )
                        }
                        className="border border-[#1E42AC] text-[#1E42AC] px-5 py-1.5 rounded-lg shadow-sm text-[12px] font-bold hover:bg-[#1E42AC] hover:text-white transition-all shrink-0 cursor-pointer"
                      >
                        {isPublic ? 'Lihat Detail' : 'Lamar'}
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 bg-white border-2 border-[#CDD6EE] rounded-[20px]">
                    <p className="text-gray-400 text-[12px]">Belum ada lowongan aktif saat ini.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Workplace Rating & Ulasan Anonim */}
            <div>
              <h3 className="font-bold text-[15px] text-[#1E42AC] mb-2">
                Rating & Ulasan Lingkungan Kerja (Anonim)
              </h3>
              <div className="bg-white border-2 border-[#CDD6EE] rounded-[20px] p-5 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
                  <div className="flex items-center gap-4">
                    <div className="text-[36px] font-bold text-[#0B173D] leading-none">
                      {ratingsData.averageRating ? Number(ratingsData.averageRating).toFixed(1) : '-'}
                    </div>
                    <div>
                      <div className="flex gap-1 mb-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={16}
                            className={
                              star <= Math.round(ratingsData.averageRating || 0)
                                ? 'text-[#FACC15]'
                                : 'text-gray-300'
                            }
                            fill={
                              star <= Math.round(ratingsData.averageRating || 0)
                                ? '#FACC15'
                                : 'none'
                            }
                          />
                        ))}
                      </div>
                      <p className="text-[12px] text-gray-500">
                        Berdasarkan {ratingsData.totalRatings || 0} ulasan pelamar anonim
                      </p>
                    </div>
                  </div>
                </div>

                {/* Form Kirim Rating */}
                <form onSubmit={handleSubmitRating} className="bg-[#FBFAFF] border border-[#CFD6F0] rounded-2xl p-4 space-y-3">
                  <p className="text-[13px] font-bold text-[#0B173D]">Tulis Ulasan Anonim Kamu</p>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRatingScore(star)}
                        className="p-0.5 cursor-pointer"
                        aria-label={`Beri ${star} bintang`}
                      >
                        <Star
                          size={22}
                          className={star <= ratingScore ? 'text-[#FACC15]' : 'text-gray-300'}
                          fill={star <= ratingScore ? '#FACC15' : 'none'}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-semibold text-gray-600">{ratingScore} / 5</span>
                  </div>
                  <textarea
                    rows={3}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Bagikan pengalamanmu tentang proses rekrutmen atau budaya kerja perusahaan ini (identitasmu selalu anonim)..."
                    className="w-full bg-white border border-gray-200 rounded-xl p-3 text-[13px] outline-none focus:border-[#1E42AC]"
                  />
                  {ratingFeedback.text && (
                    <p
                      className={`text-[12px] font-medium ${
                        ratingFeedback.type === 'success' ? 'text-[#328C4A]' : 'text-[#EF4444]'
                      }`}
                    >
                      {ratingFeedback.text}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={ratingSubmitting}
                    className="px-5 py-2 bg-[#1E42AC] text-white rounded-xl text-[13px] font-semibold hover:bg-[#153285] disabled:opacity-60 cursor-pointer"
                  >
                    {ratingSubmitting ? 'Mengirim...' : 'Kirim Ulasan Anonim'}
                  </button>
                </form>

                {/* Daftar Review */}
                <div className="space-y-3">
                  {ratingsData.ratings && ratingsData.ratings.length > 0 ? (
                    ratingsData.ratings.map((rev) => (
                      <div key={rev.ratingId} className="p-4 rounded-xl bg-[#FBFAFF] border border-black/5">
                        <div className="flex justify-between items-center mb-1.5">
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                size={13}
                                className={s <= rev.ratingScore ? 'text-[#FACC15]' : 'text-gray-300'}
                                fill={s <= rev.ratingScore ? '#FACC15' : 'none'}
                              />
                            ))}
                            <span className="ml-2 text-[11px] font-semibold text-[#6B5BAE]">
                              Pengguna Anonim
                            </span>
                          </div>
                          <span className="text-[11px] text-gray-400">
                            {new Date(rev.createdAt).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                        <p className="text-[13px] text-gray-700 leading-relaxed">
                          {rev.review || 'Memberikan penilaian bintang tanpa komentar tertulis.'}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-center text-gray-400 text-[12px] py-3">
                      Belum ada ulasan untuk perusahaan ini.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar Info Kanan */}
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-[15px] text-[#1E42AC] mb-2">Hubungi Kami</h3>
              <div className="bg-[#EAECF9] rounded-[20px] p-5 space-y-3 shadow-sm">
                <div className="flex items-center gap-3 text-[#0B173D]">
                  <Globe size={16} className="text-[#1E42AC] shrink-0" />
                  <span className="text-[12px] truncate">{detailData.website || '-'}</span>
                </div>
                <div className="flex items-center gap-3 text-[#0B173D]">
                  <Users size={16} className="text-[#1E42AC] shrink-0" />
                  <span className="text-[12px]">{detailData.employeeCount || 'Belum diatur'}</span>
                </div>
                <div className="flex items-center gap-3 text-[#0B173D]">
                  <Calendar size={16} className="text-[#1E42AC] shrink-0" />
                  <span className="text-[12px]">Sejak {foundedYear}</span>
                </div>
                <div className="flex items-center gap-3 text-[#0B173D]">
                  <Mail size={16} className="text-[#1E42AC] shrink-0" />
                  <span className="text-[12px] truncate">{detailData.contactEmail || '-'}</span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-bold text-[15px] text-[#1E42AC] mb-2">Sektor Usaha</h3>
              <div className="bg-[#EAECF9] rounded-[20px] p-5 shadow-sm min-h-[60px] flex items-center">
                <p className="text-[12px] text-[#0B173D] leading-relaxed">
                  {detailData.industry || '-'}
                </p>
              </div>
            </div>

            <div>
              <h3 className="font-bold text-[15px] text-[#1E42AC] mb-2">Lokasi Perusahaan</h3>
              <div className="bg-[#EAECF9] rounded-[20px] overflow-hidden shadow-sm">
                <svg viewBox="0 0 220 80" width="100%" height="80" className="block w-full">
                  <rect width="220" height="80" fill="#b0c8de" />
                  <rect width="220" height="40" fill="#c8ddf0" />
                  <rect x="12" y="20" width="20" height="60" fill="#567898" />
                  <rect x="44" y="12" width="24" height="68" fill="#4a6e90" />
                  <rect x="86" y="8" width="26" height="72" fill="#3d6080" />
                  <rect x="128" y="18" width="22" height="62" fill="#506890" />
                  <rect x="166" y="14" width="24" height="66" fill="#426078" />
                </svg>
                <div className="p-4 flex gap-2 items-start">
                  <MapPin size={16} className="text-red-500 shrink-0" />
                  <p className="text-[12px] text-[#0B173D] leading-snug">
                    {detailData.location || 'Lokasi belum diatur'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
