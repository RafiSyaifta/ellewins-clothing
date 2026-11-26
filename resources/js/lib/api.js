const BASE = import.meta.env.VITE_API_URL || '/api/v1';

const TOKEN_KEY = 'ellewins_admin_token';

export function getAdminToken() {
    return localStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
}

export async function api(path, { method = 'GET', body, token, headers = {}, isForm = false } = {}) {
    const opts = {
        method,
        headers: {
            Accept: 'application/json',
            ...(isForm ? {} : { 'Content-Type': 'application/json' }),
            ...headers,
        },
    };

    const authToken = token !== undefined ? token : getAdminToken();
    if (authToken) opts.headers.Authorization = `Bearer ${authToken}`;

    if (body !== undefined) {
        opts.body = isForm ? body : JSON.stringify(body);
    }

    const res = await fetch(`${BASE}${path}`, opts);
    const text = await res.text();
    let data = null;
    try {
        data = text ? JSON.parse(text) : null;
    } catch {
        data = text;
    }

    if (res.status === 401 && authToken) {
        setAdminToken(null);
        if (window.location.pathname.startsWith('/admin') && window.location.pathname !== '/admin/login') {
            window.location.assign('/admin/login');
        }
    }

    if (!res.ok) {
        const err = new Error((data && (data.message || data.error)) || `Request gagal (${res.status})`);
        err.status = res.status;
        err.data = data;
        throw err;
    }

    return data;
}

// Helper publik
export const getCategories = () => api('/categories');
export const getProducts = (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString();
    return api(`/products${qs ? `?${qs}` : ''}`);
};
export const getProduct = (slug) => api(`/products/${slug}`);
export const getSizeCharts = (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return api(`/size-charts${qs ? `?${qs}` : ''}`);
};
export const getStoreInfo = () => api('/store-info');

// Chat
export const createChatSession = (payload = {}) => api('/chat/sessions', { method: 'POST', body: payload });
export const getChatSession = (uuid) => api(`/chat/sessions/${uuid}`);
export const sendChatMessage = (uuid, content) => api(`/chat/sessions/${uuid}/messages`, { method: 'POST', body: { content } });
export const submitChatFeedback = (uuid, payload) => api(`/chat/sessions/${uuid}/feedback`, { method: 'POST', body: payload });
export const requestHandoff = (uuid, reason) => api(`/chat/sessions/${uuid}/handoff`, { method: 'POST', body: { reason } });
