import { apiClient } from "./client";

export const authApi = {
  login: (data) => apiClient.post("/auth/login/", data).then((r) => r.data),
  register: (data) => apiClient.post("/auth/register/", data).then((r) => r.data),
  me: () => apiClient.get("/auth/me/").then((r) => r.data),
  updateMe: (data) => apiClient.patch("/auth/me/", data).then((r) => r.data),
  logout: (refresh) => apiClient.post("/auth/logout/", { refresh }).then((r) => r.data),
};

export const marketplaceApi = {
  getSettings: () => apiClient.get("/core/settings/").then((r) => r.data),
  getCategories: () => apiClient.get("/vendors/categories/").then((r) => r.data),
  getVendors: (params) => apiClient.get("/vendors/", { params }).then((r) => r.data),
  getVendorBySlug: (slug) => apiClient.get(`/vendors/${slug}/`).then((r) => r.data),
  getVendorReviews: (slug) => apiClient.get(`/reviews/vendor/${slug}/`).then((r) => r.data),
  getServices: (params) => apiClient.get("/services/", { params }).then((r) => r.data),
  getServiceById: (id) => apiClient.get(`/services/${id}/`).then((r) => r.data),
};

export const bookingsApi = {
  getAvailableSlots: (serviceId, date) =>
    apiClient
      .get("/bookings/available-slots/", { params: { service_id: serviceId, date } })
      .then((r) => r.data),
  createBooking: (data) => apiClient.post("/bookings/", data).then((r) => r.data),
  listBookings: (params) => apiClient.get("/bookings/", { params }).then((r) => r.data),
  cancelBooking: (id, reason) =>
    apiClient.post(`/bookings/${id}/cancel/`, { reason }).then((r) => r.data),
  completeBooking: (id) => apiClient.post(`/bookings/${id}/complete/`).then((r) => r.data),
  createReview: (data) => apiClient.post("/reviews/", data).then((r) => r.data),
};

export const paymentsApi = {
  createOrder: (bookingId) =>
    apiClient.post("/payments/create-order/", { booking_id: bookingId }).then((r) => r.data),
  createVendorUpgradeOrder: (purpose) =>
    apiClient.post("/payments/vendor-upgrade/", { purpose }).then((r) => r.data),
  verifyPayment: (data) => apiClient.post("/payments/verify/", data).then((r) => r.data),
};

export const vendorApi = {
  getAnalytics: () => apiClient.get("/analytics/vendor/").then((r) => r.data),
  getOwnProfile: () => apiClient.get("/vendors/me/profile/").then((r) => r.data),
  updateOwnProfile: (data) => apiClient.patch("/vendors/me/profile/", data).then((r) => r.data),
  getAvailability: () => apiClient.get("/vendors/me/availability/").then((r) => r.data),
  saveAvailability: (schedule) =>
    apiClient.put("/vendors/me/availability/", { schedule }).then((r) => r.data),
  getExceptions: () => apiClient.get("/vendors/me/exceptions/").then((r) => r.data),
  createException: (data) => apiClient.post("/vendors/me/exceptions/", data).then((r) => r.data),
  deleteException: (id) => apiClient.delete(`/vendors/me/exceptions/${id}/`).then((r) => r.data),
  listMyServices: () => apiClient.get("/services/my/").then((r) => r.data),
  createService: (data) => apiClient.post("/services/my/", data).then((r) => r.data),
  updateService: (id, data) => apiClient.patch(`/services/my/${id}/`, data).then((r) => r.data),
  deleteService: (id) => apiClient.delete(`/services/my/${id}/`).then((r) => r.data),
  getWallet: () => apiClient.get("/payments/wallet/").then((r) => r.data),
  getPayouts: () => apiClient.get("/payments/payouts/").then((r) => r.data),
  requestPayout: (data) => apiClient.post("/payments/payouts/", data).then((r) => r.data),
};

export const adminApi = {
  getAnalytics: () => apiClient.get("/analytics/admin/").then((r) => r.data),
  updateSettings: (data) => apiClient.patch("/core/settings/", data).then((r) => r.data),
  listVendors: (params) => apiClient.get("/vendors/admin/list/", { params }).then((r) => r.data),
  reviewVendor: (id, data) =>
    apiClient.patch(`/vendors/admin/${id}/review/`, data).then((r) => r.data),
  listPayouts: (params) => apiClient.get("/payments/admin/payouts/", { params }).then((r) => r.data),
  processPayout: (id, data) =>
    apiClient.patch(`/payments/admin/payouts/${id}/`, data).then((r) => r.data),
  listWebhooks: () => apiClient.get("/payments/admin/webhooks/").then((r) => r.data),
};
