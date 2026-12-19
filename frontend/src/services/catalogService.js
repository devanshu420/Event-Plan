import { apiRequest } from './api';

function buildQs(params = {}) {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
  ).toString();
  return qs ? `?${qs}` : '';
}

export const catalogService = {
  getHomepage(city = 'Orai') {
    return apiRequest(`/api/homepage${buildQs({ city })}`);
  },
  getWeddingFunctions() {
    return apiRequest('/api/wedding-functions');
  },
  getVendorsByWeddingFunction(slug, params = {}) {
    return apiRequest(`/api/wedding-functions/${encodeURIComponent(slug)}/vendors${buildQs(params)}`);
  },
  getLocations() {
    return apiRequest('/api/locations');
  },
  getCollections(params = {}) {
    return apiRequest(`/api/collections${buildQs(params)}`);
  },
  getVenues(params = {}) {
    return apiRequest(`/api/venues${buildQs(params)}`);
  },
  getVenueById(idOrSlug) {
    return apiRequest(`/api/venues/${encodeURIComponent(idOrSlug)}`);
  },
  getMenus(params = {}) {
    return apiRequest(`/api/menus${buildQs(params)}`);
  },
  getPackages(params = {}) {
    return apiRequest(`/api/packages${buildQs(params)}`);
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
  getVendorCategories(params = {}) {
    return apiRequest(`/api/vendor-categories${buildQs(params)}`);
  },
  getPublicVendors(params = {}) {
    return apiRequest(`/api/vendors${buildQs(params)}`);
  },
  getVendorById(idOrSlug) {
    return apiRequest(`/api/vendors/${encodeURIComponent(idOrSlug)}`);
  },
  getPublicVendorListings(params = {}) {
    return apiRequest(`/api/vendors/listings${buildQs(params)}`);
  },
  getPublicVendorListingById(idOrSlug) {
    return apiRequest(`/api/vendors/listings/${encodeURIComponent(idOrSlug)}`);
  },
  getVendorReviews(vendorId, params = {}) {
    return apiRequest(`/api/reviews/vendor/${encodeURIComponent(vendorId)}${buildQs(params)}`);
  },
  getPublicServices(params = {}) {
    return apiRequest(`/api/services${buildQs(params)}`);
  },
  getPublicMedia(params = {}) {
    return apiRequest(`/api/media${buildQs(params)}`);
  },
  getSiteContent() {
    return apiRequest('/api/site-content');
  },
};
