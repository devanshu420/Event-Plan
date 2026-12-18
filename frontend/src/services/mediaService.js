import { apiRequest } from './api';

export const mediaService = {
  prepareUpload(payload) {
    return apiRequest('/api/media/prepare', { method: 'POST', body: payload });
  },
  registerUpload(payload) {
    return apiRequest('/api/media/register', { method: 'POST', body: payload });
  },
  uploadDirect(payload) {
    return apiRequest('/api/media/upload', { method: 'POST', body: payload });
  },
  getMyMedia() {
    return apiRequest('/api/media/my');
  },
  deleteMedia(fileId) {
    return apiRequest(`/api/media/${encodeURIComponent(fileId)}`, { method: 'DELETE' });
  },
};
