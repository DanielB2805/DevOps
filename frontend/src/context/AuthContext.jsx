import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { setAccessToken, setAuthFailureHandler } from '../services/api';

// Auth context (B-06). The access token lives in memory only (services/api.js),
// the refresh token is an httpOnly cookie the browser sends to /api/auth/*.
const AuthContext = createContext(null);

// Restore the session once per page load: refresh -> { accessToken }, then /auth/me -> CurrentUser.
// Kept at module level so React Strict Mode (effects run twice) does not refresh twice.
let restorePromise = null;

function restoreSession() {
  if (!restorePromise) {
    restorePromise = api
      .post('/auth/refresh')
      .then(({ data }) => {
        setAccessToken(data.accessToken);
        return api.get('/auth/me');
      })
      .then(({ data }) => data)
      .catch(() => {
        // Guests have no cookie (401): stay quiet and continue as a guest
        setAccessToken(null);
        return null;
      });
  }
  return restorePromise;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // 'loading' | 'guest' | 'authenticated'

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setStatus('guest');
  }, []);

  useEffect(() => {
    let ignore = false;
    restoreSession().then((restoredUser) => {
      if (ignore) return;
      setUser(restoredUser);
      setStatus(restoredUser ? 'authenticated' : 'guest');
    });
    // A refresh that fails during the session (api.js) turns the user into a guest
    setAuthFailureHandler(clearSession);
    return () => {
      ignore = true;
      setAuthFailureHandler(() => {});
    };
  }, [clearSession]);

  // POST /auth/login -> { accessToken, user }. Errors are passed on to the login page.
  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    setAccessToken(data.accessToken);
    setUser(data.user);
    setStatus('authenticated');
    return data.user;
  }, []);

  // POST /auth/register -> 201 { accessToken, user }: registering logs the user in directly.
  // Errors (400 validation, 409 email taken, 429) are passed on to the sign-up page.
  const register = useCallback(async (fields) => {
    const { data } = await api.post('/auth/register', fields);
    setAccessToken(data.accessToken);
    setUser(data.user);
    setStatus('authenticated');
    return data.user;
  }, []);

  // POST /auth/logout revokes the refresh cookie. The local state is cleared even if it fails.
  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // nothing to show: the user is logged out locally either way
    } finally {
      clearSession();
    }
  }, [clearSession]);

  // Merges changed fields (e.g. from the settings page) into the user, so the navbar updates at once
  const updateUser = useCallback((fields) => {
    setUser((current) => (current ? { ...current, ...fields } : current));
  }, []);

  const value = useMemo(
    () => ({ user, status, login, register, logout, updateUser }),
    [user, status, login, register, logout, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// The hook belongs next to its provider (Fast Refresh then reloads this file fully)
// oxlint-disable-next-line react/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
