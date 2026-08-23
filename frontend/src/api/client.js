import axios from 'axios';

// In dev, the Vite proxy forwards /api to the backend on the same origin.
// In production (frontend and backend on different domains, e.g. Vercel + Render),
// set VITE_API_URL to the full backend URL, e.g. https://nsk-backend.onrender.com
const base = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api';

const api = axios.create({
  baseURL: base,
  withCredentials: true,
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message = err.response?.data?.error || err.message || 'Something went wrong.';
    return Promise.reject(new Error(message));
  }
);

export default api;
