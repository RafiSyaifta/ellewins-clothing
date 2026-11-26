import { api } from './api';

export const adminGet = (path) => api(`/admin${path}`);
export const adminPost = (path, body) => api(`/admin${path}`, { method: 'POST', body });
export const adminPut = (path, body) => api(`/admin${path}`, { method: 'PUT', body });
export const adminPatch = (path, body) => api(`/admin${path}`, { method: 'PATCH', body });
export const adminDelete = (path) => api(`/admin${path}`, { method: 'DELETE' });
