import api from './api';

// Recruiter company profile
export const getCompany = () => api.get('/company/profile');
export const updateCompany = (data) => api.put('/company/profile', data);
export const getCompanyMembers = () => api.get('/company/members');
export const uploadCompanyLogo = (formData) =>
  api.post('/company/logo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

// Public & Job Seeker company browse
export const fetchCompanies = (params = {}) => api.get('/companies', { params });
export const getPublicCompanyDetail = (companyId) =>
  api.get(`/companies/${companyId}/public`);

// Follow / Unfollow
export const getFollowStatus = (companyId) =>
  api.get(`/companies/${companyId}/follow`);
export const followCompany = (companyId) =>
  api.post(`/companies/${companyId}/follow`);
export const unfollowCompany = (companyId) =>
  api.delete(`/companies/${companyId}/follow`);
export const fetchFollowedCompanies = () => api.get('/follows/companies');

// Workplace Ratings & Reviews
export const getCompanyRatings = (companyId, params = {}) =>
  api.get(`/companies/${companyId}/ratings`, { params });
export const submitCompanyRating = (payload) => api.post('/ratings', payload);
