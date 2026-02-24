import { createContext, useContext, useState, useCallback } from 'react';
import { useSync } from '../hooks/useSync.js';
import { useAuth } from '../hooks/useAuth.jsx';

const SyncContext = createContext(null);

export function SyncProvider({ children }) {
  const { token, person } = useAuth();
  const [syncVersion, setSyncVersion] = useState(0);

  const bumpSyncVersion = useCallback(() => {
    setSyncVersion(v => v + 1);
  }, []);

  const sync = useSync(token, person?.id, { onPullApplied: bumpSyncVersion });

  return (
    <SyncContext.Provider value={{ ...sync, syncVersion }}>
      {children}
    </SyncContext.Provider>
  );
}

export function useSyncContext() {
  const ctx = useContext(SyncContext);
  if (!ctx) throw new Error('useSyncContext must be used within SyncProvider');
  return ctx;
}
