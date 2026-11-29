import { clearTokens, getAccessToken, getAccessTokenExpiry, TOKENS_CHANGED_EVENT } from '@/utils/token';
import { isExpiredSession, refreshToken } from '@/services/auth.service';
import { toast } from 'sonner';

export const startSessionRefresh = () => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;

  const refresh = async () => {
    const token = getAccessToken();
    if (!token) return;
    try {
      await refreshToken();
    } catch (error) {
      if (stopped || getAccessToken() !== token) return;
      if (isExpiredSession(error)) {
        logTheUserout();
        return;
      }
      console.error('Unable to refresh the session', error);
      toast.error('Unable to refresh your session. Retrying shortly.');
      timer = setTimeout(refresh, 30_000);
    }
  };

  const schedule = () => {
    clearTimeout(timer);
    const token = getAccessToken();
    if (!token) return;
    try {
      const remaining = getAccessTokenExpiry(token) - Date.now();
      const delay = Math.max(0, remaining - Math.min(30_000, Math.max(0, remaining / 5)));
      timer = setTimeout(refresh, delay);
    } catch (error) {
      console.error('Unable to read access token expiration', error);
      toast.error('Unable to read your session. Please sign in again.');
    }
  };

  window.addEventListener(TOKENS_CHANGED_EVENT, schedule);
  schedule();
  return () => {
    stopped = true;
    clearTimeout(timer);
    window.removeEventListener(TOKENS_CHANGED_EVENT, schedule);
  };
};

export const logTheUserout = () => {
  clearTokens();
  toast.warning('Session expired. You have been logged out.');
  setTimeout(() => {
    window.location.href = '/sign-in';
  }, 1000);
};
