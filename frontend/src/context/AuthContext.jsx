import { createContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext();

const MAX_TIMEOUT_MS = 2147483647;

const decodeJwtPayload = (token) => {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = atob(padded);
    return JSON.parse(json);
  } catch {
    return null;
  }
};

const isTokenExpired = (token) => {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number') return false;
  return payload.exp * 1000 <= Date.now();
};

const clearStoredAuth = () => {
  localStorage.removeItem('user');
  localStorage.removeItem('token');
  delete axios.defaults.headers.common['Authorization'];
};

const readInitialAuth = () => {
  try {
    const rawUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');

    if (!rawUser) {
      if (storedToken) localStorage.removeItem('token');
      return { user: null, token: null, expired: false };
    }

    const parsedUser = JSON.parse(rawUser);
    if (storedToken && isTokenExpired(storedToken)) {
      clearStoredAuth();
      return { user: null, token: null, expired: true };
    }

    if (storedToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
    }

    return { user: parsedUser, token: storedToken || null, expired: false };
  } catch {
    clearStoredAuth();
    return { user: null, token: null, expired: false };
  }
};

export const AuthProvider = ({ children }) => {
  const [initialAuth] = useState(() => readInitialAuth());
  const [user, setUser] = useState(initialAuth.user);
  const [token, setToken] = useState(initialAuth.token);
  const [sessionNotice, setSessionNotice] = useState(
    initialAuth.expired ? 'Your session expired. Please log in again.' : ''
  );
  const loading = false;

  const logout = useCallback((reasonMessage) => {
    setUser(null);
    setToken(null);
    clearStoredAuth();
    if (typeof reasonMessage === 'string' && reasonMessage.trim()) {
      setSessionNotice(reasonMessage);
    } else {
      setSessionNotice('');
    }
  }, []);

  const login = useCallback((userData, authToken) => {
    const resolvedUser = userData?.user ? userData.user : userData;
    const resolvedToken = authToken || userData?.token || null;

    setSessionNotice('');
    setUser(resolvedUser);
    localStorage.setItem('user', JSON.stringify(resolvedUser));

    if (resolvedToken) {
      setToken(resolvedToken);
      localStorage.setItem('token', resolvedToken);
      axios.defaults.headers.common['Authorization'] = `Bearer ${resolvedToken}`;
    } else {
      setToken(null);
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
    }
  }, []);

  const updateRole = useCallback((role, newToken) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updatedUser = { ...prev, role };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      return updatedUser;
    });

    if (newToken) {
      setToken(newToken);
      localStorage.setItem('token', newToken);
      axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    }
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice('');
  }, []);

  // Keep axios Authorization header and token expiry timer synchronized
  useEffect(() => {
    if (!token) {
      delete axios.defaults.headers.common['Authorization'];
      return;
    }

    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

    const payload = decodeJwtPayload(token);
    if (!payload || typeof payload.exp !== 'number') {
      return;
    }

    const msUntilExpiry = payload.exp * 1000 - Date.now();
    if (msUntilExpiry <= 0) {
      const immediateTimer = setTimeout(() => {
        logout('Your session expired. Please log in again.');
      }, 0);
      return () => clearTimeout(immediateTimer);
    }

    const timeoutMs = Math.min(msUntilExpiry, MAX_TIMEOUT_MS);
    const timer = setTimeout(() => {
      logout('Your session expired. Please log in again.');
    }, timeoutMs);

    return () => clearTimeout(timer);
  }, [token, logout]);

  // Clear stale session automatically if an authenticated request returns 401
  useEffect(() => {
    const interceptorId = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        const status = error?.response?.status;
        const url = error?.config?.url || '';
        const isAuthCredentialRequest =
          url.includes('/api/auth/login') ||
          url.includes('/api/auth/admin/login') ||
          url.includes('/api/auth/register');

        if (status === 401 && token && !isAuthCredentialRequest) {
          logout('Your session expired. Please log in again.');
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.response.eject(interceptorId);
    };
  }, [token, logout]);

  const isAdmin = String(user?.role || '').toLowerCase() === 'admin';
  const isAuthenticated = Boolean(user);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isAdmin,
        sessionNotice,
        clearSessionNotice,
        login,
        logout,
        updateRole,
        loading
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
