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

export const messagesApi = {
  getMessages: (programId: string) =>
    api.get(`/programs/${programId}/messages`),
  getUnread: (programId: string) =>
    api.get(`/programs/${programId}/messages/unread`),
  sendUserMessage: (toId: string, content: string) =>
    api.post('/user/messages', { toId, content }),
  sendProgramMessage: (fromId: string, toId: string, type: string, content: string, priority?: number) =>
    api.post(`/programs/${fromId}/messages`, { toId, type, content, priority }),
  markAsRead: (programId: string, messageId: string) =>
    api.patch(`/programs/${programId}/messages/${messageId}/read`),
  getStats: () =>
    api.get('/messages/stats'),
};

export default api;
