import { useState, useEffect, useContext, createContext, useCallback } from 'react';
import { openDb, resetDb } from '../db/init.js';

const AuthContext = createContext(null);

const API = '/api';

async function parseApiPayload(res) {
  try {
    return await res.json();
  } catch {
    return null;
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
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, word1, word2 }),
    });
    const payload = await parseApiPayload(res);
    if (!res.ok) {
      throw new Error(payload?.error || 'Erro ao entrar');
    }

    // Garante que o DB local esteja aberto antes de entrar no fluxo autenticado.
    try {
      await openDb();
    } catch (err) {
      console.error('Falha ao preparar DB local no login:', err);
      throw new Error('Não foi possível preparar o armazenamento local. Tente novamente.');
    }

    const data = payload;
    if (!data?.token) {
      throw new Error('Resposta inválida do servidor ao entrar.');
    }
    setToken(data.token);
    setPerson(data.person);
    setIsNew(data.isNew);
    localStorage.setItem('lablab-token', data.token);
    localStorage.setItem('lablab-person', JSON.stringify(data.person));
    return data;
  }, []);

  const updateProfile = useCallback(async (updates) => {
    const res = await fetch(`${API}/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Token': token,
      },
      body: JSON.stringify(updates),
    });
    if (!res.ok) {
      const payload = await parseApiPayload(res);
      throw new Error(payload?.error || 'Erro ao salvar perfil');
    }
    const data = await parseApiPayload(res);
    if (!data?.person) {
      throw new Error('Resposta inválida do servidor ao salvar perfil.');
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
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
