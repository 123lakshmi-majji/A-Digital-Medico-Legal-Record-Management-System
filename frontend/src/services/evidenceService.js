import api from './api';

export const evidenceService = {
  getAll: (params) => api.get('/evidence', { params }),
  upload: (formData) => api.post('/upload/evidence', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  approve: (id, notes) => api.post(`/evidence/${id}/approve`, { notes }),
  reject: (id, notes) => api.post(`/evidence/${id}/reject`, { notes })
};
