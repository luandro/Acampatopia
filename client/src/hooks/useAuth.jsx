import { useState, useContext, createContext, useCallback } from 'react';
import { openDb, resetDb } from '../db/init.js';
import { buildApiUrl, isHtmlDocument, API_BASE_STORAGE_KEY } from '../config/api.js';
import i18n from '../i18n/index.js';

const AuthContext = createContext(null);

function createAuthError(message, code, cause) {
  const err = new Error(message);
  err.code = code;
  if (cause) err.cause = cause;
  return err;
}

async function parseResponseJson(res, fallbackMessage) {
  const bodyText = await res.text();
  if (!bodyText) return null;
  try {
    return JSON.parse(bodyText);
  } catch {
    if (isHtmlDocument(bodyText)) {
      throw createAuthError(
        i18n.t('auth.invalidServerHtml', { ns: 'errors' }),
        'auth-server-invalid'
      );
    }
    throw createAuthError(i18n.t(fallbackMessage, { ns: 'errors' }), 'auth-response-invalid');
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('lablab-token'));
  const [person, setPerson] = useState(() => {
    const saved = localStorage.getItem('lablab-person');
    return saved ? JSON.parse(saved) : null;
  });
  const [isNew, setIsNew] = useState(false);

  const login = useCallback(async (name, word1, word2) => {
    let res;
    try {
      res = await fetch(buildApiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, word1, word2 }),
      });
    } catch (cause) {
      throw createAuthError(
        i18n.t('auth.network', { ns: 'errors' }),
        'auth-network',
        cause
      );
    }

    const data = await parseResponseJson(res, 'auth.invalidLoginResponse');
    if (!res.ok) {
      throw new Error(data?.error || i18n.t('auth.loginFailed', { ns: 'errors' }));
    }

    // Garante que o DB local esteja aberto antes de entrar no fluxo autenticado.
    try {
      await openDb();
    } catch (err) {
      console.error('Falha ao preparar DB local no login:', err);
      throw new Error(i18n.t('auth.localStoragePrepareFailed', { ns: 'errors' }));
    }

    if (!data?.token) {
      throw createAuthError(i18n.t('auth.incompleteLoginResponse', { ns: 'errors' }), 'auth-response-invalid');
    }
    setToken(data.token);
    setPerson(data.person);
    setIsNew(data.isNew);
    localStorage.setItem('lablab-token', data.token);
    localStorage.setItem('lablab-person', JSON.stringify(data.person));
    return data;
  }, []);

  const updateProfile = useCallback(async (updates) => {
    let res;
    try {
      res = await fetch(buildApiUrl('/api/auth/profile'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Token': token,
        },
        body: JSON.stringify(updates),
      });
    } catch (cause) {
      throw createAuthError(
        i18n.t('auth.network', { ns: 'errors' }),
        'auth-network',
        cause
      );
    }

    const data = await parseResponseJson(res, 'auth.invalidProfileResponse');
    if (!res.ok) {
      throw new Error(data?.error || i18n.t('auth.profileSaveFailed', { ns: 'errors' }));
    }
    if (!data?.person) {
      throw createAuthError(i18n.t('auth.incompleteProfileResponse', { ns: 'errors' }), 'auth-response-invalid');
    }
    setPerson(data.person);
    setIsNew(false);
    localStorage.setItem('lablab-person', JSON.stringify(data.person));
    return data.person;
  }, [token]);

  const logout = useCallback(() => {
    setToken(null);
    setPerson(null);
    setIsNew(false);
    localStorage.removeItem('lablab-token');
    localStorage.removeItem('lablab-person');
    localStorage.removeItem('lablab-last-seq');
    localStorage.removeItem(API_BASE_STORAGE_KEY);
    resetDb();
  }, []);

  const value = { token, person, isNew, login, updateProfile, logout };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error(i18n.t('provider.authContextRequired', { ns: 'errors' }));
  return ctx;
}
