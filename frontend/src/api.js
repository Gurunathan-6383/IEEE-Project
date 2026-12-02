import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('s3_admin_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const getCatalog = () => api.get('/catalog').then((res) => res.data);
export const getStats = () => api.get('/stats').then((res) => res.data);
export const getProjects = (params) => api.get('/projects', { params }).then((res) => res.data.projects);
export const getProjectsPage = (params) => api.get('/projects', { params }).then((res) => res.data);
export const getProject = (id) => api.get(`/projects/${id}`).then((res) => res.data);
export const getProjectByCode = (code) => api.get(`/projects/code/${encodeURIComponent(code)}`).then((res) => res.data);
export const sendContact = (payload) => api.post('/contact', payload).then((res) => res.data);
export const requestAbstractBasePaper = (payload) => api.post('/abstract-base-paper-access', payload).then((res) => res.data);
export const placeOrder = (payload) => api.post('/orders', payload).then((res) => res.data);

export const adminApi = {
  login: (payload) => api.post('/admin/login', payload).then((res) => res.data),
  me: () => api.get('/admin/me').then((res) => res.data),
  dashboard: () => api.get('/admin/dashboard').then((res) => res.data),
  list: (resource, params) => api.get(`/admin/${resource}`, { params }).then((res) => res.data[resource]),
  listPage: (resource, params) => api.get(`/admin/${resource}`, { params }).then((res) => res.data),
  create: (resource, payload) => api.post(`/admin/${resource}`, payload).then((res) => res.data),
  update: (resource, id, payload) => api.put(`/admin/${resource}/${id}`, payload).then((res) => res.data),
  remove: (resource, id) => api.delete(`/admin/${resource}/${id}`).then((res) => res.data),
  createProject: (payload) => api.post('/admin/projects', payload, { headers: { 'Content-Type': 'multipart/form-data' } }).then((res) => res.data),
  updateProject: (id, payload) => api.put(`/admin/projects/${id}`, payload, { headers: { 'Content-Type': 'multipart/form-data' } }).then((res) => res.data),
  uploadImages: (id, files) => {
    const form = new FormData();
    files.forEach((file) => form.append('images', file));
    return api.post(`/admin/projects/${id}/images`, form, { headers: { 'Content-Type': 'multipart/form-data' } }).then((res) => res.data);
  },
  generateProjectImage: (payload) => api.post('/admin/projects/generate-image', payload).then((res) => res.data),
  searchBasePapers: (params) => api.get('/admin/base-paper-search', { params }).then((res) => res.data),
  nextProjectCode: (departmentId, domainId) => api.get('/admin/projects/next-code', { params: { department_id: departmentId, domain_id: domainId } }).then((res) => res.data),
  archiveProject: (id) => api.post(`/admin/projects/${id}/archive`).then((res) => res.data),
  restoreProject: (id) => api.post(`/admin/projects/${id}/restore`).then((res) => res.data),
  patch: (resource, id, payload) => api.patch(`/admin/${resource}/${id}`, payload).then((res) => res.data),
};

export default api;