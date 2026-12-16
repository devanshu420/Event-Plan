import { apiRequest } from './api';

export const catalogService = {
  getVenues(params = {}) {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    ).toString();
    return apiRequest(`/api/venues${qs ? `?${qs}` : ''}`);
  },
  getVenueById(idOrSlug) {
    return apiRequest(`/api/venues/${encodeURIComponent(idOrSlug)}`);
  },
  getMenus(params = {}) {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    ).toString();
    return apiRequest(`/api/menus${qs ? `?${qs}` : ''}`);
  },
  getPackages(params = {}) {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    ).toString();
    return apiRequest(`/api/packages${qs ? `?${qs}` : ''}`);
  },
  getPackageById(idOrSlug) {
    return apiRequest(`/api/packages/${encodeURIComponent(idOrSlug)}`);
  },
  calculateCustomEstimate(payload) {
    return apiRequest('/api/packages/custom-estimate', {
      method: 'POST',
      body: payload,
    });
  },
  getVendorCategories() {
    return apiRequest('/api/vendor-categories');
  },
  getPublicVendors(params = {}) {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    ).toString();
    return apiRequest(`/api/vendors${qs ? `?${qs}` : ''}`);
  },
  getVendorById(idOrSlug) {
    return apiRequest(`/api/vendors/${encodeURIComponent(idOrSlug)}`);
  },
  getPublicServices(params = {}) {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    ).toString();
    return apiRequest(`/api/services${qs ? `?${qs}` : ''}`);
  },
  getPublicMedia(params = {}) {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    ).toString();
    return apiRequest(`/api/media${qs ? `?${qs}` : ''}`);
  },
  getSiteContent() {
    return apiRequest('/api/site-content');
  },
};
