import api from './api';

// ==========================================
// ENDPOINT UNTUK RECRUITER
// ==========================================
export const fetchJobs = (params = {}) => api.get('/jobs', { params });
export const fetchJobsSummary = () => api.get('/jobs/summary');
export const createJob = (data) => api.post('/jobs', data);
export const getJobDetail = (id) => api.get(`/jobs/${id}`);
export const updateJob = (id, data) => api.put(`/jobs/${id}`, data);
export const deleteJob = (id) => api.delete(`/jobs/${id}`);

export const getJobApplicants = (jobId, params = {}) =>
  api.get(`/jobs/${jobId}/applicants`, { params });
export const getJobApplicantsSummary = (jobId) =>
  api.get(`/jobs/${jobId}/applications/summary`);
export const getApplicantDetail = (applicationId) =>
  api.get(`/applications/${applicationId}/detail`);
export const updateApplicantStatus = (applicationId, status) =>
  api.patch(`/applications/${applicationId}/status`, { status });

// ==========================================
// ENDPOINT UNTUK JOBSEEKER & PUBLIK
// ==========================================
export const fetchPublicJobs = (params = {}) => api.get('/public/jobs', { params });
export const fetchRecommendedJobs = (params = {}) =>
  api.get('/public/jobs/recommended', { params });
export const getPublicJobDetail = (id) => api.get(`/public/jobs/${id}`);

// ==========================================
// BOOKMARKS
// ==========================================
export const fetchBookmarks = () => api.get('/bookmarks');
export const addBookmark = (jobId) => api.post(`/bookmarks/${jobId}`);
export const removeBookmark = (jobId) => api.delete(`/bookmarks/${jobId}`);
export const checkBookmarkStatus = (jobId) => api.get(`/bookmarks/${jobId}/status`);

// ==========================================
// APPLICATIONS (JOB SEEKER)
// ==========================================
export const fetchApplicationSummary = () => api.get('/applications/summary');
export const revealApplicationIdentity = (applicationId) =>
  api.patch(`/applications/${applicationId}/reveal-identity`);
