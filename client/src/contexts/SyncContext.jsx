import { createContext, useContext, useState, useCallback } from 'react';
import { useSync } from '../hooks/useSync.js';
import { useAuth } from '../hooks/useAuth.jsx';
import i18n from '../i18n/index.js';

const SyncContext = createContext(null);

export function SyncProvider({ children }) {
  const { token, person } = useAuth();
  const [syncVersion, setSyncVersion] = useState(0);

  const bumpSyncVersion = useCallback(() => {
    setSyncVersion(v => v + 1);
  }, []);

  const sync = useSync(token, person?.id, { onPullApplied: bumpSyncVersion });

  return (
    <SyncContext.Provider value={{ ...sync, syncVersion, bumpSyncVersion }}>
      {children}
    </SyncContext.Provider>
  );
}

const NOOP_CTX = {
  syncVersion: 0,
  bumpSyncVersion: () => {},
  schedulePush: () => {},
  doSync: () => {},
  syncState: 'idle',
  hasPendingOps: false,
  pendingCount: 0,
  syncLog: [],
  initialLoading: false,
  initialLoadStatus: {
    phase: 'idle',
    label: i18n.t('loader.preparing', { ns: 'sync' }),
    detail: '',
    processed: 0,
    total: 0,
    percent: null,
  },
  error: null,
  retry: () => {},
};

export function useSyncContext() {
  const ctx = useContext(SyncContext);
  return ctx || NOOP_CTX;
}
