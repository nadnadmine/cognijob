import axios from 'axios';
import { getToken, getFingerprint, getBrowserFingerprint, removeToken } from '../utils/storage';

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || '/api'
).replace(/\/$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: tempel token + validasi fingerprint browser
api.interceptors.request.use(
  (config) => {
    const token = getToken();
    const savedFingerprint = getFingerprint();
    const currentBrowser = getBrowserFingerprint();

    if (token && savedFingerprint && savedFingerprint !== currentBrowser) {
      removeToken();
      return Promise.reject(new Error('Sesi tidak valid. Silakan masuk kembali.'));
    }

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: auto logout jika token expired (401)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const reqUrl = error?.config?.url || '';
    const isAuthEndpoint =
      reqUrl.includes('/auth/login') ||
      reqUrl.includes('/auth/register') ||
      reqUrl.includes('/auth/forgot-password') ||
      reqUrl.includes('/auth/reset-password');

    if (status === 401 && !isAuthEndpoint && getToken()) {
      removeToken();
      if (
        typeof window !== 'undefined' &&
        !window.location.pathname.startsWith('/login') &&
        !window.location.pathname.startsWith('/register')
      ) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const resolveFileUrl = (url) => {
  if (!url || typeof url !== 'string') return url;
  const match = url.match(/\/(?:api\/)?files\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i);
  if (match) {
    return `${API_BASE_URL}/files/${match[1]}`;
  }
  return url;
};

export default api;
