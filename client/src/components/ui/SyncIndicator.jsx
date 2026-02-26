import { useState, useCallback } from 'react';
import { useSyncContext } from '../../contexts/SyncContext.jsx';
import { useAuth } from '../../hooks/useAuth.jsx';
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
        <span>Erro{entry.message ? `: ${entry.message}` : ''}</span>
      </div>
    );
  }
  if (entry.type === 'auth-error') {
    return (
      <div className={`${s.logRow} ${s.logRowError}`}>
        <span className={s.logTime}>{time}</span>
        <span>Acesso perdido</span>
      </div>
    );
  }
  if (entry.type === 'push-rejected') {
    return (
      <div className={`${s.logRow} ${s.logRowError}`}>
        <span className={s.logTime}>{time}</span>
        <span>{entry.count} rejeitado{entry.count !== 1 ? 's' : ''}</span>
      </div>
    );
  }
  if (entry.type === 'disconnected') {
    return (
      <div className={s.logRow}>
        <span className={s.logTime}>{time}</span>
        <span>Desconectado</span>
      </div>
    );
  }
  return null;
}

export default function SyncIndicator() {
  const { syncState, hasPendingOps, pendingCount, syncLog, doSync } = useSyncContext();
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleClick = useCallback(() => {
    if (syncState === 'auth-error') {
      setShowConfirm(true);
      return;
    }
    setOpen(prev => !prev);
    if (syncState !== 'syncing') doSync();
  }, [syncState, doSync]);

  const isDisconnected = syncState === 'disconnected';
  const isAuthError = syncState === 'auth-error';
  const isSyncing = syncState === 'syncing';
  const isError = syncState === 'error';

  // Disconnected: clay badge
  if (isDisconnected) {
    return (
      <div className={s.wrapper}>
        <button className={`${s.btn} ${s.disconnectedBadge}`} onClick={handleClick} aria-label="Desconectado">
          <span>Desconectado</span>
          <Icon name="cloud-off" size={18} />
        </button>
        {open && <Panel syncLog={syncLog} pendingCount={pendingCount} onClose={() => setOpen(false)} />}
      </div>
    );
  }

  // Auth error: red badge, click shows confirm
  if (isAuthError) {
    return (
      <div className={s.wrapper}>
        <button className={`${s.btn} ${s.errorBadge}`} onClick={handleClick} aria-label="Acesso perdido">
          <span>Acesso perdido</span>
          <Icon name="cloud-off" size={18} />
        </button>
        {showConfirm && (
          <ConfirmLogout
            onConfirm={logout}
            onCancel={() => setShowConfirm(false)}
          />
        )}
      </div>
    );
  }

  // Error badge
  if (isError) {
    return (
      <div className={s.wrapper}>
        <button className={`${s.btn} ${s.errorBadge}`} onClick={handleClick} aria-label="Erro de conexão">
          <span>Erro</span>
          <Icon name="cloud-off" size={18} />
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

function ConfirmLogout({ onConfirm, onCancel }) {
  return (
    <>
      <div className={s.backdrop} onClick={onCancel} />
      <div className={s.confirmPanel}>
        <p className={s.confirmText}>
          Você perdeu acesso.<br />
          Deseja sair e entrar de novo?<br />
          Seus dados locais serão apagados.
        </p>
        <div className={s.confirmActions}>
          <button className={s.confirmCancel} onClick={onCancel}>Cancelar</button>
          <button className={s.confirmLogout} onClick={onConfirm}>Sair</button>
        </div>
      </div>
    </>
  );
}

function Panel({ syncLog, pendingCount, onClose }) {
  return (
    <>
      <div className={s.backdrop} onClick={onClose} />
      <div className={s.panel}>
        <div className={s.panelHeader}>
          <span>Sincronização</span>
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
