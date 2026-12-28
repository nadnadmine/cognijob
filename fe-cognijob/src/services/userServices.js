import api from './api';

export const fetchUserProfile = () => api.get('/users/profile');
export const fetchUserProfilePreview = () => api.get('/users/profile/preview');
export const updateUserProfile = (data) => api.put('/users/profile', data);

export const uploadUserPhoto = (formData) =>
  api.post('/users/photo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

export const uploadUserCV = (formData) =>
  api.post('/users/cv', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

export const deleteUserCV = () => api.delete('/users/cv');

export const changePassword = (data) => api.post('/users/change-password', data);
export const deleteAccount = () => api.delete('/users/account');

// Recruiter notification preferences
export const getRecruiterPreferences = () => api.get('/users/preferences');
export const updateRecruiterPreferences = (data) =>
  api.put('/users/preferences', data);
