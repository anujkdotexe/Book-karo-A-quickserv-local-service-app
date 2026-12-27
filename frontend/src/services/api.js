import axios from 'axios';
import { handleSessionExpired } from './navigationService';
import { cached, clearCache } from './cache';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8081/api/v1';

// The free-tier backend sleeps when idle. One shared "waking up" notice replaces per-page warnings.
export const SERVER_WAKING_EVENT = 'server-waking';
const SLOW_REQUEST_MS = 4000;
const GET_RETRY_DELAYS_MS = [3000, 10000, 20000];
const slowRequests = new Set();

const notifyWaking = () => {
  window.dispatchEvent(new CustomEvent(SERVER_WAKING_EVENT, { detail: { waking: slowRequests.size > 0 } }));
};

const trackStart = (config) => {
  config.slowTimer = setTimeout(() => {
    slowRequests.add(config.slowTimer);
    notifyWaking();
  }, SLOW_REQUEST_MS);
};

const trackEnd = (config) => {
  if (!config?.slowTimer) return;
  clearTimeout(config.slowTimer);
  if (slowRequests.delete(config.slowTimer)) notifyWaking();
};

export const isTokenExpired = (token) => {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(base64));
    return Boolean(exp) && exp * 1000 < Date.now();
  } catch (e) {
    return true;
  }
};

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    trackStart(config);
    return config;
  },
  (error) => Promise.reject(error)
);

// Writes to these paths can change cached data
const CACHED_DATA_WRITES = /^\/(admin|settings|categories|vendor\/services)/;
const invalidateAfterWrite = (config) => {
  if (config && config.method !== 'get' && CACHED_DATA_WRITES.test(config.url)) clearCache();
};

api.interceptors.response.use(
  (response) => {
    trackEnd(response.config);
    invalidateAfterWrite(response.config);
    return response;
  },
  async (error) => {
    const { config, response } = error;
    trackEnd(config);
    // A failed write may still have changed something
    invalidateAfterWrite(config);

    // A cancelled request is not a network failure
    if (axios.isCancel(error)) {
      return Promise.reject(error);
    }

    if (!response) {
      // Retry reads only, so a sleeping server never causes a duplicate write
      const attempt = config?.retryCount || 0;
      if (config?.method === 'get' && attempt < GET_RETRY_DELAYS_MS.length) {
        config.retryCount = attempt + 1;
        await new Promise((resolve) => setTimeout(resolve, GET_RETRY_DELAYS_MS[attempt]));
        return api.request(config);
      }
      const networkError = new Error('Network error. Please check your internet connection and try again.');
      networkError.isNetworkError = true;
      return Promise.reject(networkError);
    }

    // Only end a session that exists. Spring can answer 403 for an expired token.
    const token = localStorage.getItem('token');
    if (token && (response.status === 401 || (response.status === 403 && isTokenExpired(token)))) {
      handleSessionExpired();
    }

    if (response.status === 500) {
      error.userMessage = 'Server error. Please try again later.';
    } else if (response.status === 404) {
      error.userMessage = 'The requested resource was not found.';
    } else if (response.status === 403) {
      error.userMessage = 'You do not have permission to perform this action.';
    }

    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
};

export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
  changePassword: (data) => api.put('/users/change-password', data),
  uploadProfilePicture: (file) => {
    const body = new FormData();
    body.append('file', file);
    // Without this, axios would turn the form into JSON because of the default content type
    return api.post('/users/profile-picture', body, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
};

export const categoryAPI = {
  getAll: () => cached('categories', () => api.get('/categories')),
};

export const onboardingAPI = {
  getStatus: () => api.get('/vendor/onboarding'),
  apply: (data) => api.post('/vendor/onboarding', data),
};

export const serviceAPI = {
  searchServices: (filters, page, size, sortBy, sortDir, signal) =>
    api.get('/services', {
      signal,
      params: {
        search: filters.keyword?.trim() || undefined,
        category: filters.category || undefined,
        city: filters.city || undefined,
        location: filters.location?.trim() || undefined,
        minPrice: filters.minPrice || undefined,
        maxPrice: filters.maxPrice || undefined,
        minRating: filters.minRating || undefined,
        page,
        size,
        sortBy: sortBy || 'averageRating',
        sortDir: sortDir || 'desc'
      },
    }),
  getServiceById: (id) => api.get(`/services/${id}`),
  getVendorInfo: (id) => api.get(`/services/${id}/vendor`),
  getCities: () => cached('cities', () => api.get('/services/cities')),
  getCategories: () => cached('service-categories', () => api.get('/services/categories')),
  getTrendingSearches: () => cached('trending', () => api.get('/services/trending')),
};

export const bookingAPI = {
  getUserBookings: (status, page, size) => api.get('/bookings', {
    params: { status: status || undefined, page, size }
  }),
  getStatusCounts: () => api.get('/bookings/counts'),
  getBookingById: (id) => api.get(`/bookings/${id}`),
  updateBookingStatus: (id, status) => api.put(`/bookings/${id}/status`, { status }),
  cancelBooking: (id) => api.put(`/bookings/${id}/cancel`),
};

export const reviewAPI = {
  createReview: (data) => api.post('/reviews', data),
  submitReview: (data) => api.post('/reviews', data), // Keep for backward compatibility
  getServiceReviews: (serviceId, rating = null) =>
    api.get(`/reviews/service/${serviceId}`, {
      params: { rating },
    }),
  markHelpful: (reviewId) => api.post(`/reviews/${reviewId}/helpful`),
};

export const addressAPI = {
  getUserAddresses: () => api.get('/addresses'),
  createAddress: (data) => api.post('/addresses', data),
  updateAddress: (id, data) => api.put(`/addresses/${id}`, data),
  deleteAddress: (id) => api.delete(`/addresses/${id}`),
  setDefaultAddress: (id) => api.put(`/addresses/${id}/set-default`),
};

export const favoriteAPI = {
  getFavorites: () => api.get('/favorites'),
  addToFavorites: (serviceId) => api.post(`/favorites/${serviceId}`),
  removeFromFavorites: (serviceId) => api.delete(`/favorites/${serviceId}`),
  checkFavorite: (serviceId) => api.get(`/favorites/${serviceId}/check`),
};

export const cartAPI = {
  getCartItems: () => api.get('/cart'),
  addToCart: (serviceId, quantity = 1) => api.post('/cart/add', { serviceId, quantity }),
  removeFromCart: (cartItemId) => api.delete(`/cart/${cartItemId}`),
  clearCart: () => api.delete('/cart/clear'),
  getCartCount: () => api.get('/cart/count'),
  getQuote: (couponCode) => api.get('/cart/quote', { params: { couponCode: couponCode || undefined } }),
  checkout: (data) => api.post('/cart/checkout', data),
};

export const paymentAPI = {
  getPaymentHistory: () => api.get('/payments/history'),
  getPaymentDetails: (paymentId) => api.get(`/payments/${paymentId}`),
};

export const refundAPI = {
  requestRefund: (bookingId, reason) => api.post('/refunds/request', { bookingId, reason }),
  getUserRefunds: () => api.get('/refunds/user'),
  getRefundByBooking: (bookingId) => api.get(`/refunds/booking/${bookingId}`),
  getAllRefunds: (status = null, page = 0, size = 20) => {
    const params = new URLSearchParams({ page, size });
    if (status) params.append('status', status);
    return api.get(`/refunds/admin?${params}`);
  },
  approveRefund: (refundId) => api.patch(`/refunds/${refundId}/approve`),
  rejectRefund: (refundId, reason) => api.patch(`/refunds/${refundId}/reject`, null, { params: { reason } }),
};

export const adminAPI = {
  getAuditLogs: (params = {}) => api.get('/admin/audit-logs', { params }),
  getDashboardStats: () => api.get('/admin/dashboard/stats'),
};

export const searchAPI = {
  autocomplete: (query, limit = 10) => 
    api.get('/services/autocomplete', { params: { q: query, limit } }),
  getTrending: () => api.get('/services/trending'),
};

export const notificationAPI = {
  getUnreadCount: () => api.get('/notifications/unread-count'),
  getRecent: (limit = 10) => api.get('/notifications/recent', { params: { limit } }),
  getAll: (page = 0, size = 20) => api.get('/notifications', { params: { page, size } }),
  getById: (notificationId) => api.get(`/notifications/${notificationId}`),
  markAsRead: (notificationId) => api.put(`/notifications/${notificationId}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  deleteNotification: (notificationId) => api.delete(`/notifications/${notificationId}`),
  deleteAllNotifications: () => api.delete('/notifications/clear-all'),
};

export const contentAPI = {
  // Announcements
  getAllAnnouncements: () => api.get('/admin/content/announcements'),
  getActiveAnnouncements: () => api.get('/admin/content/announcements/active'),
  getAnnouncementsByAudience: (audience) => api.get('/admin/content/announcements/audience', { params: { audience } }),
  createAnnouncement: (data) => api.post('/admin/content/announcements', data),
  updateAnnouncement: (id, data) => api.put(`/admin/content/announcements/${id}`, data),
  deleteAnnouncement: (id) => api.delete(`/admin/content/announcements/${id}`),
  toggleAnnouncementStatus: (id) => api.put(`/admin/content/announcements/${id}/toggle`),
  resendAnnouncementNotifications: (id) => api.post(`/admin/content/announcements/${id}/resend-notifications`),
  
  // FAQs
  getAllFAQs: () => api.get('/admin/content/faqs'),
  getActiveFAQs: (category) => api.get('/admin/content/faqs/active', { params: { category } }),
  getPublicFAQs: (category) => cached(`faqs:${category || ''}`, () => api.get('/faqs', { params: { category } })),
  createFAQ: (data) => api.post('/admin/content/faqs', data),
  updateFAQ: (id, data) => api.put(`/admin/content/faqs/${id}`, data),
  deleteFAQ: (id) => api.delete(`/admin/content/faqs/${id}`),
  toggleFAQStatus: (id) => api.put(`/admin/content/faqs/${id}/toggle`),
  
  // Banners
  getAllBanners: () => api.get('/admin/content/banners'),
  getActiveBanners: () => api.get('/admin/content/banners/active'),
  createBanner: (data) => api.post('/admin/content/banners', data),
  updateBanner: (id, data) => api.put(`/admin/content/banners/${id}`, data),
  deleteBanner: (id) => api.delete(`/admin/content/banners/${id}`),
  toggleBannerStatus: (id) => api.put(`/admin/content/banners/${id}/toggle`),
};

export default api;

