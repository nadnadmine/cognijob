import api from './api';
import { saveToken, saveUser } from '../utils/storage';

const handleAuthResponse = (response) => {
  const payload = response.data;
  const token = payload?.data?.token || payload?.token;
  const user = payload?.data?.user || payload?.user;

  if (token) {
    saveToken(token);
  }
  if (user) {
    saveUser(user);
  }
  return payload;
};

export const registerJobSeeker = async (userData) => {
  const response = await api.post('/auth/register/job-seeker', userData);
  return handleAuthResponse(response);
};

export const registerRecruiter = async (userData) => {
  const response = await api.post('/auth/register/recruiter', userData);
  return handleAuthResponse(response);
};

export const login = async (credentials) => {
  const response = await api.post('/auth/login', credentials);
  return handleAuthResponse(response);
};

export const forgotPassword = async (email) => {
  const response = await api.post('/auth/forgot-password', { email });
  return response.data;
};

export const resetPassword = async ({ token, newPassword }) => {
  const response = await api.post('/auth/reset-password', { token, newPassword });
  return response.data;
};

export const getMe = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};
