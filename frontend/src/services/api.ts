import axios from 'axios';
import type {
  ApiResponse,
  CreateProgramRequest,
  SystemControlRequest,
  GridConfigRequest,
} from '@shared/types';

const API_BASE_URL = 'http://localhost:4000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const programsApi = {
  getAll: () => api.get('/programs'),
  getById: (id: string) => api.get(`/programs/${id}`),
  create: (data: CreateProgramRequest) => api.post('/programs', data),
  delete: (id: string) => api.delete(`/programs/${id}`),
  evolve: (id: string) => api.post(`/programs/${id}/evolve`),
};

export const controlApi = {
  control: (action: SystemControlRequest['action']) =>
    api.post('/control', { action }),
  getStats: () => api.get('/control/stats'),
  getConfig: () => api.get('/control/config'),
  updateConfig: (data: GridConfigRequest) => api.post('/control/config', data),
};

export default api;
