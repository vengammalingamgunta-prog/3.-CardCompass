import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cardcompass_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const orig = err.config;
    if (err.response?.status === 401 && orig && !orig._retry && !orig.url?.includes('/auth/auto-session')) {
      orig._retry = true;
      try {
        const { data } = await api.post('/auth/auto-session');
        localStorage.setItem('cardcompass_token', data.token);
        orig.headers.Authorization = `Bearer ${data.token}`;
        return api(orig);
      } catch {}
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  autoSession: () => api.post('/auth/auto-session'),
};

export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data: Record<string, unknown>) => api.put('/users/profile', data),
  getSavedCards: () => api.get('/users/saved-cards'),
  toggleSaveCard: (cardId: string) => api.post(`/users/saved-cards/${cardId}`),
  updateCompareCards: (cardIds: string[]) => api.put('/users/compare-cards', { cardIds }),
};

export const cardsAPI = {
  getAll: (params?: { category?: string; search?: string; feeFilter?: string }) => api.get('/cards', { params }),
  getBySlug: (slug: string) => api.get(`/cards/slug/${slug}`),
  sendApplyOtp: (slug: string, phone: string) => api.post('/cards/apply-otp/send', { slug, phone }),
  verifyApplyOtp: (slug: string, phone: string, otp: string) => api.post('/cards/apply-otp/verify', { slug, phone, otp }),
  getRecommendations: (preferences: Record<string, unknown>, isAuthenticated: boolean) =>
    api.post(isAuthenticated ? '/cards/recommendations' : '/cards/recommendations/public', { preferences }),
  compare: (cardIds: string[], preferences?: object) => api.post('/cards/compare', { cardIds, preferences }),
  trackApply: (cardId: string, applicantLabel?: string) => api.post(`/cards/track-apply/${cardId}`, { applicantLabel }),
  hostVerify: (pin: string) => api.post('/cards/host/verify', { pin }),
  hostUpdateCard: (cardId: string, data: { totalCommission: number; userCashbackAmount: number; affiliateUrl: string }, pin: string) =>
    api.put(`/cards/host/${cardId}`, data, { headers: { 'x-host-pin': pin } }),
  hostUpdateApplicationStatus: (appId: string, status: 'Pending' | 'Purchased' | 'Rejected', pin: string) =>
    api.put(`/cards/host/applications/${appId}`, { status }, { headers: { 'x-host-pin': pin } }),
  hostAddManualPurchase: (data: { cardId: string; applicantLabel: string; status: 'Pending' | 'Purchased' | 'Rejected' }, pin: string) =>
    api.post('/cards/host/applications/manual', data, { headers: { 'x-host-pin': pin } }),
};

export const aiAPI = {
  chat: (message: string, conversationId?: string) => api.post('/ai/chat', { message, conversationId }),
  finder: (query: string, followUpPreferences?: Record<string, unknown>) => api.post('/ai/finder', { query, followUpPreferences }),
  getHistory: () => api.get('/ai/history'),
  clearHistory: (conversationId: string) => api.delete(`/ai/history/${conversationId}`),
};

export const systemAPI = {
  health: () => api.get('/health'),
};

export default api;
