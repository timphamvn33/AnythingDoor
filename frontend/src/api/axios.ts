import axios from 'axios';
import { getAccessToken } from '@/utils/token';
import { isExpiredSession, refreshToken } from '@/services/auth.service';
import { logTheUserout } from '@/services/auto-logout';
import { AUTH_ENDPOINTS } from '@/api/endpoints';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/',
  withCredentials: true,
});

// Attach access token to every request
api.interceptors.request.use(config => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  res => res,
  async error => {
    const originalRequest = error.config;

    const requestUrl: string = originalRequest?.url || '';
    const isPublicAuthRequest = [
      AUTH_ENDPOINTS.LOGIN,
      AUTH_ENDPOINTS.SIGNUP,
      AUTH_ENDPOINTS.REFRESH_TOKEN,
    ].some(endpoint => requestUrl.includes(endpoint));

    if (error.response?.status === 401 && !originalRequest._retry && !isPublicAuthRequest) {
      originalRequest._retry = true;

      const currentToken = getAccessToken();
      try {
        const sentToken = originalRequest.headers?.Authorization;
        const accessToken =
          currentToken && sentToken && sentToken !== `Bearer ${currentToken}`
            ? currentToken
            : (await refreshToken()).accessToken;
        originalRequest.headers.Authorization = 'Bearer ' + accessToken;
        return api(originalRequest);
      } catch (err) {
        if (isExpiredSession(err) && currentToken && getAccessToken() === currentToken) {
          logTheUserout();
        }
        return Promise.reject(err);
      }
    }

    return Promise.reject(error);
  },
);

export default api;
