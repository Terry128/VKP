import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Создаём axios instance
const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Интерсептор: автоматически добавляем токен ко всем запросам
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

// Интерсептор: обработка ошибок 401 (неавторизован)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 && window.location.pathname !== '/login') {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

// ============ AUTH ============
export const authAPI = {
    login: (data) => api.post('/auth/login', data),
    register: (data) => api.post('/auth/register', data),
    getMe: () => api.get('/auth/me')
};

// ============ EXAMS ============
export const examsAPI = {
    getAll: () => api.get('/exams'),
    getById: (id) => api.get(`/exams/${id}`),
    create: (data) => api.post('/exams', data),
    update: (id, data) => api.put(`/exams/${id}`, data),
    delete: (id) => api.delete(`/exams/${id}`),
    submit: (id, answers) => api.post(`/exams/${id}/submit`, { answers })
};

// ============ RESULTS ============
export const resultsAPI = {
    getMy: () => api.get('/results/my'),
    getAll: () => api.get('/results')
};

// ============ OPTIMIZATION ============
export const optimizationAPI = {
    run: (data) => api.post('/optimize', data),
    getAll: () => api.get('/optimizations'),
    getById: (id) => api.get(`/optimizations/${id}`)
};

// ============ STATS ============
export const statsAPI = {
    get: () => api.get('/stats')
};

export default api;
