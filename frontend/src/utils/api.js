import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const api = axios.create({
  baseURL: `${API_URL}/api`,
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle 401 errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// API Services
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (email, password, role) => api.post('/auth/register', { email, password, role }),
  me: () => api.get('/auth/me'),
  listUsers: () => api.get('/auth/users'),
};

export const projectAPI = {
  create: (data) => api.post('/projects', data),
  list: () => api.get('/projects'),
  get: (id) => api.get(`/projects/${id}`),
};

export const chillerAPI = {
  create: (data) => api.post('/chillers', data),
  list: (projectId) => api.get('/chillers', { params: { project_id: projectId } }),
  update: (id, data) => api.put(`/chillers/${id}`, data),
  delete: (id) => api.delete(`/chillers/${id}`),
};

export const pumpAPI = {
  create: (data) => api.post('/pumps', data),
  list: (projectId) => api.get('/pumps', { params: { project_id: projectId } }),
  delete: (id) => api.delete(`/pumps/${id}`),
};

export const coolingTowerAPI = {
  create: (data) => api.post('/cooling-towers', data),
  list: (projectId) => api.get('/cooling-towers', { params: { project_id: projectId } }),
  delete: (id) => api.delete(`/cooling-towers/${id}`),
};

export const ratedDataAPI = {
  create: (data) => api.post('/rated-data', data),
  get: (equipmentId) => api.get(`/rated-data/${equipmentId}`),
};

export const weatherBinAPI = {
  create: (data) => api.post('/weather-bin', data),
  list: (projectId) => api.get('/weather-bin', { params: { project_id: projectId } }),
};

export const dashboardAPI = {
  getKPIs: (projectId) => api.get(`/kpis/${projectId}`),
};

export const uploadAPI = {
  chillers: (file, projectId) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('project_id', projectId);
    return api.post('/upload/chillers', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  pumps: (file, projectId) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('project_id', projectId);
    return api.post('/upload/pumps', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  coolingTowers: (file, projectId) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('project_id', projectId);
    return api.post('/upload/cooling-towers', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const aiAPI = {
  analyze: (projectId, analysisType = 'general') =>
    api.post('/ai/analyze', { project_id: projectId, analysis_type: analysisType }),
};
