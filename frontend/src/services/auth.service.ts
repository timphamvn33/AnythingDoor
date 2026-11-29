import api from '@/api/axios';
import axios from 'axios';
import { AUTH_ENDPOINTS } from '@/api/endpoints';
import type { LogininPayload, SignupPayload } from '@/schemas/auth.schema';
import type { User } from '@/types/user.types';
import { saveTokens, clearTokens, getRefreshToken } from '@/utils/token';

export const login = async (data: LogininPayload) => {
  try {
    const res = await api.post(AUTH_ENDPOINTS.LOGIN, data);
    const { accessToken, refreshToken, user } = res.data;
    saveTokens(accessToken, refreshToken);
    return user;
  } catch (error: any) {
    console.error('Login error:', error.response?.data || error.message);
    throw error;
  }
};

export const signup = async (data: SignupPayload): Promise<string> => {
  try {
    const res = await api.post(AUTH_ENDPOINTS.SIGNUP, data);
    return res.data.message;
  } catch (error: any) {
    const message = error.response?.data?.message || 'Signup failed. Please try again.';
    throw new Error(message);
  }
};

export const verifyEmail = async (token: string, password: string): Promise<string> => {
  try {
    const res = await api.post(AUTH_ENDPOINTS.VERIFY_EMAIL, { token, password });
    return res.data.message;
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.message || 'Unable to verify your email.');
    }
    throw error;
  }
};

export const logout = async () => {
  try {
    await api.post(AUTH_ENDPOINTS.LOGOUT);
  } finally {
    clearTokens();
  }
};

export const updatePassword = async (data: { id: string; password: string }) => {
  const res = await api.post(AUTH_ENDPOINTS.UPDATE_PASSWORD, data);
  const { accessToken, refreshToken, user } = res.data;
  saveTokens(accessToken, refreshToken);
  return user;
};

export const forgotPassword = async (email: string): Promise<string> => {
  try {
    const res = await api.post(AUTH_ENDPOINTS.FORGOT_PASSWORD, { email });
    return res.data.message;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Unable to send the reset email.');
  }
};

export const resetPassword = async (token: string, password: string): Promise<string> => {
  try {
    const res = await api.post(AUTH_ENDPOINTS.RESET_PASSWORD, { token, password });
    return res.data.message;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Unable to reset the password.');
  }
};

class MissingRefreshTokenError extends Error {}

export const isExpiredSession = (error: unknown) =>
  error instanceof MissingRefreshTokenError ||
  (axios.isAxiosError(error) && (error.response?.status === 401 || error.response?.status === 403));

interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

let refreshInFlight: Promise<RefreshResponse> | undefined;

export const refreshToken = () => {
  if (refreshInFlight) return refreshInFlight;

  const refresh = getRefreshToken();
  refreshInFlight = (async () => {
    if (!refresh) throw new MissingRefreshTokenError('No refresh token found');
    const res = await api.post<RefreshResponse>(AUTH_ENDPOINTS.REFRESH_TOKEN, {
      refreshToken: refresh,
    });
    if (getRefreshToken() !== refresh) throw new Error('Session changed during token refresh');
    const { accessToken, refreshToken: newRefresh, user } = res.data;
    localStorage.setItem('user', JSON.stringify(user));
    saveTokens(accessToken, newRefresh);
    return { accessToken, refreshToken: newRefresh, user };
  })().finally(() => {
    refreshInFlight = undefined;
  });
  return refreshInFlight;
};

export const getAdminData = async () => {
  const res = await api.get(AUTH_ENDPOINTS.ADMIN);
  return res.data;
};

export const getStoredUser = () => {
  const stored = localStorage.getItem('user');
  return stored ? JSON.parse(stored) : null;
};
