import React, { useState, useEffect } from 'react';
import { Search, MapPin, ChevronDown, Loader2, Bookmark } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  fetchPublicJobs,
  fetchRecommendedJobs,
  fetchBookmarks,
  addBookmark,
  removeBookmark,
} from '../../services/jobServices';
import { getToken, getUser } from '../../utils/storage';

export default function DashboardJobseeker({ isPublic = false }) {
  const navigate = useNavigate();
  const token = getToken();
  const user = getUser();
  const isJobSeekerAuth = Boolean(
    !isPublic && token && (user?.role === 'job_seeker' || user?.role === 'jobseeker')
  );

  const [publicJobs, setPublicJobs] = useState([]);
  const [recommendedJobs, setRecommendedJobs] = useState([]);
  const [bookmarkedIds, setBookmarkedIds] = useState(new Set());
  const [bookmarkLoadingId, setBookmarkLoadingId] = useState(null);
  const [activeTab, setActiveTab] = useState('explore'); // 'explore' | 'bookmarked'
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedType, setSelectedType] = useState('');

  const [showAllRecommended, setShowAllRecommended] = useState(false);
  const [showAllActive, setShowAllActive] = useState(false);

  const getDaysAgo = (dateString) => {
    if (!dateString) return 'Baru saja';
    const days = Math.max(0, Math.floor((new Date() - new Date(dateString)) / (1000 * 60 * 60 * 24)));
    if (days === 0) return 'Dibuka hari ini';
    return `Dibuka ${days} hari lalu`;
  };

  useEffect(() => {
    const getJobsData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const requests = [fetchPublicJobs({ limit: 50 }).catch((err) => ({ error: err }))];
        if (isJobSeekerAuth) {
          requests.push(fetchRecommendedJobs({ limit: 10 }).catch((err) => ({ error: err })));
          requests.push(fetchBookmarks().catch((err) => ({ error: err })));
        }

        const [publicRes, recommendedRes, bookmarkRes] = await Promise.all(requests);

        const mapJobData = (job) => ({
          id: job.jobId || job.id,
          title: job.title || 'Posisi Tidak Disebutkan',
          company: job.company?.companyName || job.companyName || 'Perusahaan Rahasia',
          companyLogoUrl: job.companyLogoUrl || null,
          location: job.location || '-',
          level: job.level || '-',
          type: job.employmentType || '-',
          skills: job.skills || '',
          salary: job.salaryRange || 'Dirahasiakan',
          posted: getDaysAgo(job.createdAt),
        });

        if (!publicRes.error) {
          const pJobsList = publicRes.data?.data?.jobs || publicRes.data?.data || [];
          if (Array.isArray(pJobsList)) {
            setPublicJobs(pJobsList.map(mapJobData));
          }
        } else {
          setError('Gagal memuat lowongan pekerjaan. Silakan coba lagi nanti.');
        }

        if (recommendedRes && !recommendedRes.error) {
          const rJobsList = recommendedRes.data?.data?.jobs || recommendedRes.data?.data || [];
          if (Array.isArray(rJobsList)) {
            setRecommendedJobs(rJobsList.map(mapJobData));
          }
        }

        if (bookmarkRes && !bookmarkRes.error) {
          const bList = bookmarkRes.data?.data?.bookmarks || [];
          setBookmarkedIds(new Set(bList.map((b) => b.jobId)));
        }
      } catch {
        setError('Gagal memuat lowongan pekerjaan. Silakan coba lagi nanti.');
      } finally {
        setIsLoading(false);
      }
    };

    getJobsData();
  }, [isJobSeekerAuth]);

  const handleToggleBookmark = async (e, jobId) => {
    e.stopPropagation();
    if (!isJobSeekerAuth) {
      navigate('/login');
      return;
    }

    setBookmarkLoadingId(jobId);
    const isSaved = bookmarkedIds.has(jobId);
    try {
      if (isSaved) {
        await removeBookmark(jobId);
        setBookmarkedIds((prev) => {
          const next = new Set(prev);
          next.delete(jobId);
          return next;
        });
      } else {
        await addBookmark(jobId);
        setBookmarkedIds((prev) => new Set(prev).add(jobId));
      }
    } catch {
      // Ignore duplicate/conflict silently
    } finally {
      setBookmarkLoadingId(null);
    }
  };

  const getDetailPath = (jobId) =>
    isPublic ? `/jobs/${jobId}` : `/jobseeker/joblisting/${jobId}`;

  const locations = [...new Set(publicJobs.map((j) => j.location))].filter((l) => l && l !== '-');
  const levels = [...new Set(publicJobs.map((j) => j.level))].filter((l) => l && l !== '-');
  const types = [...new Set(publicJobs.map((j) => j.type))].filter((t) => t && t !== '-');

  const applyFilters = (jobsArray) =>
    jobsArray.filter((job) => {
      const q = searchTerm.toLowerCase();
      const matchSearch =
        !q ||
        job.title.toLowerCase().includes(q) ||
        job.company.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q) ||
        job.skills.toLowerCase().includes(q);
      const matchLocation = selectedLocation === '' ? true : job.location === selectedLocation;
      const matchLevel = selectedLevel === '' ? true : job.level === selectedLevel;
      const matchType = selectedType === '' ? true : job.type === selectedType;
      return matchSearch && matchLocation && matchLevel && matchType;
    });

  const basePublicJobs =
    activeTab === 'bookmarked'
      ? publicJobs.filter((j) => bookmarkedIds.has(j.id))
      : publicJobs;

  const filteredPublicJobs = applyFilters(basePublicJobs);
  const filteredRecommendedJobs = applyFilters(recommendedJobs);

  const displayedRecommended = showAllRecommended
    ? filteredRecommendedJobs
    : filteredRecommendedJobs.slice(0, 3);
  const displayedActive = showAllActive
    ? filteredPublicJobs
    : filteredPublicJobs.slice(0, 6);

  if (isLoading) {
    return (
      <div className="w-full flex flex-col min-h-[70vh] items-center justify-center bg-[#FBFAFF]">
        <Loader2 className="animate-spin text-[#1E42AC]" size={40} />
        <p className="mt-4 text-[#1E42AC] font-semibold">Memuat lowongan pekerjaan...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full flex flex-col min-h-[70vh] items-center justify-center bg-[#FBFAFF] px-4">
        <div className="bg-red-100 p-4 rounded-xl text-red-600 font-semibold mb-4">{error}</div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-5 py-2 bg-[#1E42AC] text-white font-bold rounded-lg shadow-md hover:bg-[#112664] cursor-pointer"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col min-h-screen pb-10 animate-fade-in bg-[#FBFAFF]">
      <div className="w-full max-w-[1000px] mx-auto px-4 md:px-8 pt-8">
        {isPublic && (
          <div className="text-center mb-6">
            <h1 className="text-[24px] md:text-[28px] font-bold text-[#0B173D]">
              Jelajahi Lowongan <span className="italic text-[#1E42AC]">Tanpa Bias</span>
            </h1>
            <p className="text-[13px] md:text-[14px] text-gray-500 mt-1">
              Temukan peluang karier terbuka dan lamar secara anonim bersama CogniJob.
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
            placeholder="Cari posisi, perusahaan, skill, atau lokasi..."
            className="w-full h-[45px] pl-12 pr-4 rounded-xl bg-white border border-gray-300 shadow-sm focus:outline-none focus:ring-1 focus:ring-[#1E42AC] text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* FILTER SECTION */}
        <div className="text-center mb-6">
          <p className="font-bold text-[15px] mb-3 text-[#0B173D]">
            Filter Lowongan Pekerjaan Berdasarkan:
          </p>
          <div className="flex justify-center gap-3 flex-wrap">
            <div className="relative w-[160px]">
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
              <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#1E42AC]">
                <ChevronDown size={16} />
              </div>
            </div>

            <div className="relative w-[160px]">
              <select
                className="w-full h-[36px] appearance-none bg-white border border-[#1E42AC] text-[#1E42AC] font-semibold text-[13px] rounded-full shadow-sm px-4 focus:outline-none cursor-pointer truncate pr-8"
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
              >
                <option value="">Semua Level</option>
                {levels.map((lvl) => (
                  <option key={lvl} value={lvl}>{lvl}</option>
                ))}
              </select>
              <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#1E42AC]">
                <ChevronDown size={16} />
              </div>
            </div>

            <div className="relative w-[160px]">
              <select
                className="w-full h-[36px] appearance-none bg-white border border-[#1E42AC] text-[#1E42AC] font-semibold text-[13px] rounded-full shadow-sm px-4 focus:outline-none cursor-pointer truncate pr-8"
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
              >
                <option value="">Semua Tipe</option>
                {types.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
              <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#1E42AC]">
                <ChevronDown size={16} />
              </div>
            </div>
          </div>
        </div>

        {/* TAB EXPLORE vs BOOKMARKED (Job Seeker Authenticated) */}
        {isJobSeekerAuth && (
          <div className="flex gap-6 border-b border-gray-200 mb-6">
            <button
              type="button"
              onClick={() => setActiveTab('explore')}
              className={`pb-2.5 text-[14px] font-semibold transition-all cursor-pointer ${
                activeTab === 'explore'
                  ? 'text-[#1E42AC] border-b-2 border-[#1E42AC]'
                  : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              Semua Lowongan ({publicJobs.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('bookmarked')}
              className={`pb-2.5 text-[14px] font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'bookmarked'
                  ? 'text-[#1E42AC] border-b-2 border-[#1E42AC]'
                  : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              <Bookmark size={15} />
              Disimpan ({bookmarkedIds.size})
            </button>
          </div>
        )}

        {/* EMPTY STATE */}
        {filteredPublicJobs.length === 0 && (activeTab === 'bookmarked' || filteredRecommendedJobs.length === 0) ? (
          <div className="text-center py-10 bg-white border-2 border-dashed border-[#CDD6EE] rounded-[20px]">
            <p className="text-[13px] text-gray-500">
              {activeTab === 'bookmarked'
                ? 'Belum ada lowongan yang kamu simpan. Klik ikon bookmark pada lowongan untuk menyimpannya.'
                : 'Lowongan pekerjaan tidak ditemukan. Silakan ubah kata kunci atau filter Anda.'}
            </p>
          </div>
        ) : (
          <>
            {/* SECTION: DIREKOMENDASIKAN */}
            {activeTab === 'explore' && isJobSeekerAuth && filteredRecommendedJobs.length > 0 && (
              <div className="mb-10">
                <div className="flex justify-between items-end mb-4">
                  <h2 className="font-bold text-[18px] text-[#0B173D]">Direkomendasikan Untukmu</h2>
                  {filteredRecommendedJobs.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setShowAllRecommended(!showAllRecommended)}
                      className="text-[#1E42AC] text-[13px] font-semibold underline cursor-pointer"
                    >
                      {showAllRecommended ? 'Sembunyikan' : 'Lihat Semua'}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {displayedRecommended.map((job) => {
                    const isSaved = bookmarkedIds.has(job.id);
                    return (
                      <div
                        key={job.id}
                        className="bg-white border-2 border-[#CDD6EE] rounded-[20px] p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col"
                      >
                        <div className="flex justify-between items-start mb-4">
                          {job.companyLogoUrl ? (
                            <img
                              src={job.companyLogoUrl}
                              alt={job.company}
                              className="w-12 h-12 rounded-xl object-cover border border-black/10"
                            />
                          ) : (
                            <div className="w-12 h-12 bg-[#112664] rounded-xl flex items-center justify-center text-white font-bold text-xl">
                              {job.company.substring(0, 2).toUpperCase()}
                            </div>
                          )}
                          <button
                            type="button"
                            disabled={bookmarkLoadingId === job.id}
                            onClick={(e) => handleToggleBookmark(e, job.id)}
                            aria-label="Simpan lowongan"
                            className={`p-2 rounded-lg transition-colors cursor-pointer ${
                              isSaved
                                ? 'bg-[#EEF2FF] text-[#1E42AC]'
                                : 'text-gray-400 hover:bg-gray-100 hover:text-[#1E42AC]'
                            }`}
                          >
                            <Bookmark size={18} fill={isSaved ? 'currentColor' : 'none'} />
                          </button>
                        </div>

                        <h3 className="font-bold text-[15px] text-[#0B173D] truncate">{job.title}</h3>
                        <p className="text-gray-400 text-[13px] mb-3 truncate">{job.company}</p>
                        <div className="flex justify-between items-center mt-auto">
                          <div className="flex items-center gap-1 text-gray-400 text-[12px] font-medium truncate">
                            <MapPin size={14} className="text-[#1E42AC] shrink-0" />
                            <span className="truncate">{job.location}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(getDetailPath(job.id), {
                                state: {
                                  jobTitle: job.title,
                                  location: job.location,
                                  jobType: job.type,
                                  salary: job.salary,
                                },
                              })
                            }
                            className="text-[#1E42AC] text-[12px] font-bold hover:underline shrink-0 ml-2 cursor-pointer"
                          >
                            Lihat Detail
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SECTION: JELAJAHI LOWONGAN AKTIF / DISIMPAN */}
            {filteredPublicJobs.length > 0 && (
              <div>
                <div className="flex justify-between items-end mb-4">
                  <h2 className="font-bold text-[18px] text-[#0B173D]">
                    {activeTab === 'bookmarked' ? 'Lowongan yang Kamu Simpan' : 'Jelajahi Lowongan Aktif'}
                  </h2>
                  {filteredPublicJobs.length > 6 && (
                    <button
                      type="button"
                      onClick={() => setShowAllActive(!showAllActive)}
                      className="text-[#1E42AC] text-[13px] font-semibold underline cursor-pointer"
                    >
                      {showAllActive ? 'Sembunyikan' : 'Lihat Semua'}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {displayedActive.map((job) => {
                    const isSaved = bookmarkedIds.has(job.id);
                    return (
                      <div
                        key={job.id}
                        className="bg-white border-2 border-[#CDD6EE] rounded-[20px] p-5 shadow-sm flex flex-col hover:shadow-md transition-shadow"
                      >
                        <div className="flex justify-between items-start gap-2 mb-4">
                          <div className="flex gap-3 min-w-0">
                            {job.companyLogoUrl ? (
                              <img
                                src={job.companyLogoUrl}
                                alt={job.company}
                                className="w-12 h-12 rounded-xl object-cover border border-black/10 shrink-0"
                              />
                            ) : (
                              <div className="w-12 h-12 bg-[#112664] rounded-xl flex items-center justify-center text-white font-bold text-xl shrink-0">
                                {job.company.substring(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div className="overflow-hidden">
                              <h3 className="font-bold text-[14px] text-[#0B173D] leading-tight truncate">
                                {job.title}
                              </h3>
                              <p className="text-gray-400 text-[11px] truncate mt-0.5">{job.company}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={bookmarkLoadingId === job.id}
                            onClick={(e) => handleToggleBookmark(e, job.id)}
                            aria-label="Simpan lowongan"
                            className={`p-1.5 rounded-lg transition-colors shrink-0 cursor-pointer ${
                              isSaved
                                ? 'bg-[#EEF2FF] text-[#1E42AC]'
                                : 'text-gray-400 hover:bg-gray-100 hover:text-[#1E42AC]'
                            }`}
                          >
                            <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-y-2 gap-x-2 text-gray-500 text-[11px] mb-2 font-medium">
                          <span className="flex items-center gap-1">
                            <MapPin size={12} className="text-[#1E42AC]" /> {job.location}
                          </span>
                          {job.level !== '-' && (
                            <span className="px-2 py-0.5 bg-[#EAECF9] rounded text-[#1E42AC]">
                              {job.level}
                            </span>
                          )}
                          {job.type !== '-' && (
                            <span className="px-2 py-0.5 bg-[#EAECF9] rounded text-[#1E42AC]">
                              {job.type}
                            </span>
                          )}
                        </div>
                        <p className="text-[#0B173D] text-[12px] font-bold mb-4">{job.salary}</p>

                        <div className="mt-auto flex justify-between items-center">
                          <span className="text-[#98BDEA] text-[10px] italic">{job.posted}</span>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(getDetailPath(job.id), {
                                state: {
                                  jobTitle: job.title,
                                  location: job.location,
                                  jobType: job.type,
                                  salary: job.salary,
                                },
                              })
                            }
                            className="border border-[#1E42AC] text-[#1E42AC] px-5 py-1.5 rounded-lg shadow-sm text-[12px] font-bold hover:bg-[#1E42AC] hover:text-white transition-all cursor-pointer"
                          >
                            {isPublic ? 'Lihat Detail' : 'Lamar'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
