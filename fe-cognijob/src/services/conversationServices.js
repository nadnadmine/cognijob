import api from './api';

// Daftar semua percakapan user (job seeker & recruiter)
export const fetchConversations = () => api.get('/conversations');

// Recruiter membuka (atau mengambil) percakapan untuk satu lamaran
export const openConversation = (applicationId) =>
  api.post(`/conversations/applications/${applicationId}`);

// Detail percakapan beserta pesan (paginated)
export const fetchConversationMessages = (id, page = 1, limit = 50) =>
  api.get(`/conversations/${id}`, { params: { page, limit } });

// Kirim pesan baru
export const sendMessage = (id, body) =>
  api.post(`/conversations/${id}/messages`, { body });

// Tandai percakapan sebagai sudah dibaca
export const markConversationRead = (id) =>
  api.patch(`/conversations/${id}/read`);
