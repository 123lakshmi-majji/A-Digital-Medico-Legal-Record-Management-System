import api from './api';

export const caseService = {
  getAll: () => api.get('/cases'),
  getById: (id) => api.get(`/cases/${id}`),
  create: (data) => api.post('/cases', data),
  update: (id, data) => api.put(`/cases/${id}`, data),
  getTimeline: (caseId) => api.get(`/cases/${caseId}/timeline`),
  getLegalStats: () => api.get('/legal/dashboard/stats'),
  getCaseTimeline: () => api.get('/legal/dashboard/timeline')
};
