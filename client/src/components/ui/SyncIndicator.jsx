import { useState, useCallback } from 'react';
import { useSyncContext } from '../../contexts/SyncContext.jsx';
import Icon from './Icon.jsx';
import s from './SyncIndicator.module.css';

function formatTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function LogEntry({ entry }) {
  const time = formatTime(entry.time);
  if (entry.type === 'push') {
    return (
      <div className={s.logRow}>
        <span className={s.logTime}>{time}</span>
        <span className={s.logArrow}>↑</span>
        <span>{entry.sent} enviado{entry.sent !== 1 ? 's' : ''}</span>
      </div>
    );
  }
  if (entry.type === 'pull') {
    return (
      <div className={s.logRow}>
        <span className={s.logTime}>{time}</span>
        <span className={s.logArrow}>↓</span>
        <span>{entry.received} recebido{entry.received !== 1 ? 's' : ''}</span>
      </div>
    );
  }
  if (entry.type === 'error') {
    return (
      <div className={`${s.logRow} ${s.logRowError}`}>
        <span className={s.logTime}>{time}</span>
        <span>Falhou</span>
      </div>
    );
  }
  if (entry.type === 'offline') {
    return (
      <div className={s.logRow}>
        <span className={s.logTime}>{time}</span>
        <span>Sem rede</span>
      </div>
    );
  }
  return null;
}

export default function SyncIndicator() {
  const { syncState, hasPendingOps, pendingCount, syncLog, doSync } = useSyncContext();
  const [open, setOpen] = useState(false);

  const handleClick = useCallback(() => {
    setOpen(prev => !prev);
    if (syncState !== 'syncing') doSync();
  }, [syncState, doSync]);

  const isOnline = syncState !== 'offline';
  const isSyncing = syncState === 'syncing';
  const isError = syncState === 'error';

  // Offline: prominent badge
  if (!isOnline) {
    return (
      <div className={s.wrapper}>
        <button className={`${s.btn} ${s.offlineBadge}`} onClick={handleClick} aria-label="Sem rede">
          <Icon name="cloud-off" size={18} />
          <span>Sem rede</span>
        </button>
        {open && <Panel syncLog={syncLog} pendingCount={pendingCount} onClose={() => setOpen(false)} />}
      </div>
    );
  }

  // Error badge
  if (isError) {
    return (
      <div className={s.wrapper}>
        <button className={`${s.btn} ${s.errorBadge}`} onClick={handleClick} aria-label="Erro de conexão">
          <Icon name="cloud-off" size={18} />
          <span>Erro</span>
        </button>
        {open && <Panel syncLog={syncLog} pendingCount={pendingCount} onClose={() => setOpen(false)} />}
      </div>
    );
  }

  // Online: dot + optional spinning icon
  const ringClass = hasPendingOps ? `${s.dotRing} ${s.dotRingPending}` : s.dotRing;

  return (
    <div className={s.wrapper}>
      <button className={s.btn} onClick={handleClick} aria-label={isSyncing ? 'Atualizando' : 'Conectado'}>
        <span className={ringClass}>
          {isSyncing && (
            <span className={s.spinWrap}>
              <Icon name="sync" size={16} color="var(--leaf-soft)" className={s.spinning} />
            </span>
          )}
          <span className={`${s.dot} ${s.dotOk}`} />
        </span>
      </button>
      {open && <Panel syncLog={syncLog} pendingCount={pendingCount} onClose={() => setOpen(false)} />}
    </div>
  );
}

function Panel({ syncLog, pendingCount, onClose }) {
  return (
    <>
      <div className={s.backdrop} onClick={onClose} />
      <div className={s.panel}>
        <div className={s.panelHeader}>
          <span>Histórico</span>
          <button className={s.panelClose} onClick={onClose} aria-label="Fechar">
            <Icon name="x" size={14} />
          </button>
        </div>
        {pendingCount > 0 && (
          <div className={s.pendingBar}>
            {pendingCount} pendente{pendingCount !== 1 ? 's' : ''}
          </div>
        )}
        <div className={s.panelBody}>
          {syncLog.length === 0 ? (
            <div className={s.logEmpty}>Nenhuma atividade ainda</div>
          ) : (
            syncLog.map((entry, i) => <LogEntry key={i} entry={entry} />)
          )}
        </div>
      </div>
    </>
  );
}
