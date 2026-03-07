import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useSyncContext } from '../../contexts/SyncContext.jsx';
import { useAuth } from '../../hooks/useAuth.jsx';
import Icon from './Icon.jsx';
import s from './SyncIndicator.module.css';

function formatTime(iso, locale) {
  const d = new Date(iso);
  return d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

function LogEntry({ entry, locale, t }) {
  const time = formatTime(entry.time, locale);
  if (entry.type === 'push') {
    return (
      <div className={s.logRow}>
        <span className={s.logTime}>{time}</span>
        <span className={s.logArrow}>↑</span>
        <span>{t('log.sent', { count: entry.sent })}</span>
      </div>
    );
  }
  if (entry.type === 'pull') {
    return (
      <div className={s.logRow}>
        <span className={s.logTime}>{time}</span>
        <span className={s.logArrow}>↓</span>
        <span>{t('log.received', { count: entry.received })}</span>
      </div>
    );
  }
  if (entry.type === 'error') {
    return (
      <div className={`${s.logRow} ${s.logRowError}`}>
        <span className={s.logTime}>{time}</span>
        <span>{entry.message ? `${t('log.error')}: ${entry.message}` : t('log.error')}</span>
      </div>
    );
  }
  if (entry.type === 'auth-error') {
    return (
      <div className={`${s.logRow} ${s.logRowError}`}>
        <span className={s.logTime}>{time}</span>
        <span>{t('log.accessLost')}</span>
      </div>
    );
  }
  if (entry.type === 'push-rejected') {
    return (
      <div className={`${s.logRow} ${s.logRowError}`}>
        <span className={s.logTime}>{time}</span>
        <span>{t('log.rejected', { count: entry.count })}</span>
      </div>
    );
  }
  if (entry.type === 'disconnected') {
    return (
      <div className={s.logRow}>
        <span className={s.logTime}>{time}</span>
        <span>{t('log.disconnected')}</span>
      </div>
    );
  }
  return null;
}

export default function SyncIndicator() {
  const { t, i18n } = useTranslation('sync');
  const { syncState, hasPendingOps, pendingCount, syncLog, doSync } = useSyncContext();
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const locale = i18n.resolvedLanguage || i18n.language || 'pt-BR';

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
        <button className={`${s.btn} ${s.disconnectedBadge}`} onClick={handleClick} aria-label={t('badge.disconnected')}>
          <span>{t('badge.disconnected')}</span>
          <Icon name="cloud-off" size={18} />
        </button>
        {open && <Panel syncLog={syncLog} pendingCount={pendingCount} onClose={() => setOpen(false)} t={t} locale={locale} />}
      </div>
    );
  }

  // Auth error: red badge, click shows confirm
  if (isAuthError) {
    return (
      <div className={s.wrapper}>
        <button className={`${s.btn} ${s.errorBadge}`} onClick={handleClick} aria-label={t('badge.accessLost')}>
          <span>{t('badge.accessLost')}</span>
          <Icon name="cloud-off" size={18} />
        </button>
        {showConfirm && (
          <ConfirmLogout
            onConfirm={logout}
            onCancel={() => setShowConfirm(false)}
            t={t}
          />
        )}
      </div>
    );
  }

  // Error badge
  if (isError) {
    return (
      <div className={s.wrapper}>
        <button className={`${s.btn} ${s.errorBadge}`} onClick={handleClick} aria-label={t('badge.connectionError')}>
          <span>{t('badge.error')}</span>
          <Icon name="cloud-off" size={18} />
        </button>
        {open && <Panel syncLog={syncLog} pendingCount={pendingCount} onClose={() => setOpen(false)} t={t} locale={locale} />}
      </div>
    );
  }

  // Online: dot + optional spinning icon
  const ringClass = hasPendingOps ? `${s.dotRing} ${s.dotRingPending}` : s.dotRing;

  return (
    <div className={s.wrapper}>
      <button className={s.btn} onClick={handleClick} aria-label={isSyncing ? t('badge.updating') : t('badge.connected')}>
        <span className={ringClass}>
          {isSyncing && (
            <span className={s.spinWrap}>
              <Icon name="sync" size={16} color="var(--leaf-soft)" className={s.spinning} />
            </span>
          )}
          <span className={`${s.dot} ${s.dotOk}`} />
        </span>
      </button>
      {open && <Panel syncLog={syncLog} pendingCount={pendingCount} onClose={() => setOpen(false)} t={t} locale={locale} />}
    </div>
  );
}

function ConfirmLogout({ onConfirm, onCancel, t }) {
  return (
    <>
      <div className={s.backdrop} onClick={onCancel} />
      <div className={s.confirmPanel}>
        <p className={s.confirmText}>
          {t('confirmLogout.line1')}<br />
          {t('confirmLogout.line2')}<br />
          {t('confirmLogout.line3')}
        </p>
        <div className={s.confirmActions}>
          <button className={s.confirmCancel} onClick={onCancel}>{t('confirmLogout.cancel')}</button>
          <button className={s.confirmLogout} onClick={onConfirm}>{t('confirmLogout.logout')}</button>
        </div>
      </div>
    </>
  );
}

function Panel({ syncLog, pendingCount, onClose, t, locale }) {
  return (
    <>
      <div className={s.backdrop} onClick={onClose} />
      <div className={s.panel}>
        <div className={s.panelHeader}>
          <span>{t('panel.title')}</span>
          <button className={s.panelClose} onClick={onClose} aria-label={t('panel.close')}>
            <Icon name="x" size={14} />
          </button>
        </div>
        {pendingCount > 0 && (
          <div className={s.pendingBar}>
            {t('panel.pending', { count: pendingCount })}
          </div>
        )}
        <div className={s.panelBody}>
          {syncLog.length === 0 ? (
            <div className={s.logEmpty}>{t('panel.empty')}</div>
          ) : (
            syncLog.map((entry, i) => <LogEntry key={i} entry={entry} locale={locale} t={t} />)
          )}
        </div>
      </div>
    </>
  );
}
