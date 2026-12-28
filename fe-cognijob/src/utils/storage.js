const TOKEN_KEY = 'auth_token';
const USER_KEY = 'user_data';
const FINGERPRINT_KEY = 'browser_fingerprint';

export const getBrowserFingerprint = () => {
  try {
    return btoa(unescape(encodeURIComponent(navigator.userAgent || 'unknown')));
  } catch {
    return 'default-fp';
  }
};

export const saveToken = (token) => {
  if (!token) return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(FINGERPRINT_KEY, getBrowserFingerprint());
};

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const getFingerprint = () => localStorage.getItem(FINGERPRINT_KEY);

export const removeToken = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem('user');
  localStorage.removeItem(FINGERPRINT_KEY);
};

export const saveUser = (user) => {
  if (!user) return;
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const getUser = () => {
  const data = localStorage.getItem(USER_KEY) || localStorage.getItem('user');
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};
