import { useState, useEffect, useContext, createContext } from 'react';
import { useTranslation } from 'react-i18next';
import { openDb, getDb, saveDb } from '../db/init.js';

const DbContext = createContext(null);

export function DbProvider({ children }) {
  const { t } = useTranslation('common');
  const [db, setDb] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    openDb()
      .then((database) => {
        setDb(database);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to open database:', err);
        setError(err);
        setLoading(false);
      });
  }, []);

  // Salvar banco periodicamente
  useEffect(() => {
    if (!db) return;
    const interval = setInterval(saveDb, 5000);
    const handleBeforeUnload = () => saveDb();
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      clearInterval(interval);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [db]);

  if (loading) {
    return null;
  }

  if (error) {
    return (
      <div style={{ padding: 24, textAlign: 'center', color: '#BF4E3A' }}>
        {t('errors.dbInit')}
      </div>
    );
  }

  return (
    <DbContext.Provider value={db}>
      {children}
    </DbContext.Provider>
  );
}

export function useDb() {
  const db = useContext(DbContext);
  if (!db) throw new Error('useDb must be used within DbProvider');
  return db;
}
