import { useState, useEffect, useContext, createContext, useCallback } from 'react';
import { resetDb } from '../db/init.js';

const AuthContext = createContext(null);

const API = '/api';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('lablab-token'));
  const [person, setPerson] = useState(() => {
    const saved = localStorage.getItem('lablab-person');
    return saved ? JSON.parse(saved) : null;
  });
  const [isNew, setIsNew] = useState(false);

  const login = useCallback(async (word1, word2) => {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ word1, word2 }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Erro ao entrar');
    }
    const data = await res.json();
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
      const err = await res.json();
      throw new Error(err.error || 'Erro ao salvar perfil');
    }
    const data = await res.json();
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
