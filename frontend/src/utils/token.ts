import { jwtDecode } from 'jwt-decode';

export const TOKENS_CHANGED_EVENT = 'auth-tokens-changed';

export const getAccessToken = () => localStorage.getItem('accessToken');
export const getRefreshToken = () => localStorage.getItem('refreshToken');

export const getAccessTokenExpiry = (token: string) => {
  const { exp } = jwtDecode<{ exp?: number }>(token);
  if (typeof exp !== 'number' || !Number.isFinite(exp)) {
    throw new Error('Access token has no valid expiration');
  }
  return exp * 1000;
};

export const saveTokens = (access: string, refresh: string) => {
  localStorage.setItem('accessToken', access);
  localStorage.setItem('refreshToken', refresh);
  window.dispatchEvent(new Event(TOKENS_CHANGED_EVENT));
};

export const clearTokens = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
  window.dispatchEvent(new Event(TOKENS_CHANGED_EVENT));
};
