import { apiRequest } from './api';

export const eventService = {
  // Enquiries
  submitEnquiry(payload) {
    return apiRequest('/api/enquiries', { method: 'POST', body: payload });
  },
  getEnquiries(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/api/enquiries${qs ? `?${qs}` : ''}`);
  },
  getEnquiryById(id) {
    return apiRequest(`/api/enquiries/${id}`);
  },
  updateEnquiryStatus(id, payload) {
    return apiRequest(`/api/enquiries/${id}/status`, { method: 'PATCH', body: payload });
  },

  // Events & Functions
  getEvents() {
    return apiRequest('/api/events');
  },
  createEvent(payload) {
    return apiRequest('/api/events', { method: 'POST', body: payload });
  },
  getEventById(id) {
    return apiRequest(`/api/events/${id}`);
  },
  updateEvent(id, payload) {
    return apiRequest(`/api/events/${id}`, { method: 'PATCH', body: payload });
  },
  confirmEvent(id) {
    return apiRequest(`/api/events/${id}/confirm`, { method: 'POST' });
  },
  createEventFunction(eventId, payload) {
    return apiRequest(`/api/events/${eventId}/functions`, { method: 'POST', body: payload });
  },
  updateEventFunction(functionId, payload) {
    return apiRequest(`/api/event-functions/${functionId}`, { method: 'PATCH', body: payload });
  },
  addPaymentMilestone(eventId, payload) {
    return apiRequest(`/api/events/${eventId}/payments`, { method: 'POST', body: payload });
  },
  updatePaymentMilestone(paymentId, payload) {
    return apiRequest(`/api/events/payments/${paymentId}`, { method: 'PATCH', body: payload });
  },
  addExpense(eventId, payload) {
    return apiRequest(`/api/events/${eventId}/expenses`, { method: 'POST', body: payload });
  },

  // Quotations
  getQuotations(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/api/quotations${qs ? `?${qs}` : ''}`);
  },
  createQuotation(payload) {
    return apiRequest('/api/quotations', { method: 'POST', body: payload });
  },
  addQuotationVersion(id, payload) {
    return apiRequest(`/api/quotations/${id}/versions`, { method: 'POST', body: payload });
  },
  approveQuotation(id, comment = '') {
    return apiRequest(`/api/quotations/${id}/approve`, { method: 'POST', body: { comment } });
  },
  rejectQuotation(id, decision = 'REVISION_REQUESTED', comment = '') {
    return apiRequest(`/api/quotations/${id}/reject`, {
      method: 'POST',
      body: { decision, comment },
    });
  },

  // Saved Items
  getSavedItems() {
    return apiRequest('/api/saved');
  },
  toggleSavedItem(payload) {
    return apiRequest('/api/saved/toggle', { method: 'POST', body: payload });
  },
  removeSavedItem(itemType, itemId) {
    return apiRequest(`/api/saved/${encodeURIComponent(itemType)}/${encodeURIComponent(itemId)}`, {
      method: 'DELETE',
    });
  },
  syncGuestSavedItems(items) {
    return apiRequest('/api/saved/sync', { method: 'POST', body: { items } });
  },

  // Notifications
  getMyNotifications() {
    return apiRequest('/api/notifications/me');
  },
  markNotificationRead(id) {
    return apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' });
  },
  markAllNotificationsRead() {
    return apiRequest('/api/notifications/read-all', { method: 'PATCH' });
  },

  // Vendor Portal
  getMyVendorProfile() {
    return apiRequest('/api/vendors/me');
  },
  updateMyVendorProfile(payload) {
    return apiRequest('/api/vendors/me', { method: 'PATCH', body: payload });
  },
  createVendorService(payload) {
    return apiRequest('/api/vendors/services', { method: 'POST', body: payload });
  },
  updateVendorService(id, payload) {
    return apiRequest(`/api/vendors/services/${id}`, { method: 'PATCH', body: payload });
  },
  deleteVendorService(id) {
    return apiRequest(`/api/vendors/services/${id}`, { method: 'DELETE' });
  },
  updateMyAvailability(payload) {
    return apiRequest('/api/vendors/me/availability', { method: 'PATCH', body: payload });
  },
  getMyVendorEnquiries() {
    return apiRequest('/api/vendors/me/enquiries');
  },
  getMyVendorAssignments() {
    return apiRequest('/api/vendors/me/assignments');
  },
  respondVendorAssignment(eventId, decision, notes = '') {
    return apiRequest(`/api/vendors/me/assignments/${eventId}/respond`, {
      method: 'PATCH',
      body: { decision, notes },
    });
  },
  submitVendorQuotation(payload) {
    return apiRequest('/api/vendors/me/quotations', { method: 'POST', body: payload });
  },

  // Admin
  getAdminOverview() {
    return apiRequest('/api/admin/overview');
  },
  approveVendor(id, adminNotes = '') {
    return apiRequest(`/api/admin/vendors/${id}/approve`, { method: 'PATCH', body: { adminNotes } });
  },
  rejectVendor(id, rejectionReason) {
    return apiRequest(`/api/admin/vendors/${id}/reject`, {
      method: 'PATCH',
      body: { rejectionReason },
    });
  },
  suspendVendor(id, reason = '') {
    return apiRequest(`/api/admin/vendors/${id}/suspend`, { method: 'PATCH', body: { reason } });
  },
  activateVendor(id) {
    return apiRequest(`/api/admin/vendors/${id}/activate`, { method: 'PATCH' });
  },
  updateUserRole(id, role) {
    return apiRequest(`/api/admin/users/${id}/role`, { method: 'PATCH', body: { role } });
  },
  updateUserAccountStatus(id, accountStatus) {
    return apiRequest(`/api/admin/users/${id}/status`, {
      method: 'PATCH',
      body: { accountStatus },
    });
  },
  getAdminAuditLogs() {
    return apiRequest('/api/admin/audit-logs');
  },
  getAdminNotifications() {
    return apiRequest('/api/admin/notifications');
  },
  retryAdminNotifications() {
    return apiRequest('/api/admin/notifications/retry', { method: 'POST' });
  },
  updateSiteContent(payload) {
    return apiRequest('/api/admin/site-content', { method: 'PATCH', body: payload });
  },
};
