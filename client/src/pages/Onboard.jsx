import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth.jsx';
import {
  getApiBaseUrl,
  getDefaultApiBaseUrl,
  resetApiBaseUrl,
  setApiBaseUrl,
} from '../config/api.js';
import { setLocale, getCurrentLocale } from '../i18n/index.js';
import Button from '../components/ui/Button.jsx';
import s from './Onboard.module.css';

const SERVER_ERROR_CODES = new Set(['auth-network', 'auth-server-invalid', 'auth-response-invalid']);

function formatEndpoint(endpoint, sameDomainLabel) {
  return endpoint || sameDomainLabel;
}

export default function Onboard() {
  const { t } = useTranslation('onboarding');
  const tc = useTranslation('common').t;
  const { login } = useAuth();
  const [name, setName] = useState('');
  const [words, setWords] = useState(['', '']);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showServerConfig, setShowServerConfig] = useState(() => {
    const native = Boolean(window.Capacitor?.isNativePlatform?.());
    return native && !getApiBaseUrl();
  });
  const [serverValue, setServerValue] = useState(() => getApiBaseUrl() || '');
  const [serverError, setServerError] = useState('');
  const [serverHint, setServerHint] = useState('');
  const [locale, setLocaleState] = useState(() => getCurrentLocale());

  const handleLocaleChange = (loc) => {
    setLocale(loc);
    setLocaleState(loc);
  };

  const allFilled = name.trim().length > 0 && words.every((w) => w.trim().length > 0);
  const isNative = Boolean(window.Capacitor?.isNativePlatform?.());
  const needsServerUrl = isNative && !getApiBaseUrl();
  const canShowServerConfig = needsServerUrl || Boolean(error && SERVER_ERROR_CODES.has(error.code));

  const handleNameChange = (value) => {
    setName(value);
    setError(null);
    if (!needsServerUrl) setShowServerConfig(false);
    setServerError('');
  };

  const handleChange = (i, value) => {
    setWords((prev) => {
      const next = [...prev];
      next[i] = value;
      return next;
    });
    setError(null);
    if (!needsServerUrl) setShowServerConfig(false);
    setServerError('');
  };

  const handleSubmit = async () => {
    if (!allFilled || loading) return;
    setLoading(true);
    setError(null);
    setShowServerConfig(false);
    try {
      await login(name, words[0], words[1]);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(t('errors.enter')));
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSubmit();
  };

  const openServerConfig = () => {
    setServerError('');
    setServerHint('');
    setServerValue(getApiBaseUrl() || '');
    setShowServerConfig(true);
  };

  const closeServerConfig = () => {
    setServerError('');
    setShowServerConfig(false);
  };

  const saveServer = () => {
    try {
      const saved = setApiBaseUrl(serverValue);
      setServerHint(t('server.saved', { server: saved }));
      setServerError('');
      setShowServerConfig(false);
      setError(null);
    } catch (err) {
      setServerError(err.message || t('server.invalidUrl'));
    }
  };

  const restoreDefaultServer = () => {
    resetApiBaseUrl();
    setServerValue(getApiBaseUrl() || '');
    setServerError('');
    setServerHint(t('server.restoredDefault'));
    setShowServerConfig(false);
    setError(null);
  };

  return (
    <div className={s.page}>
      <div className={s.header}>
        <p className={s.eyebrow}>{t('eyebrow')}</p>
        <h1 className={s.logo}>
          <span className="color-leaf">Lab</span>
          <span className="color-clay">Lab</span>
        </h1>
      </div>

      <div className={s.center}>
        <p className={s.instructions}>{t('instructions')}</p>

        <div className={s.fields}>
          <div className={s.fieldInner}>
            <span className={s.fieldLabel}>{t('fields.name')}</span>
            <input
              type="text"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t('fields.name')}
              autoFocus
              className={`${s.input} ${name.trim().length > 0 ? s.inputFilled : ''}`}
            />
          </div>
          {[0, 1].map((i) => {
            const filled = words[i].trim().length > 0;
            return (
              <div key={i} className={s.fieldInner}>
                <span className={s.fieldLabel}>{t('fields.word', { index: i + 1 })}</span>
                <input
                  type="text"
                  value={words[i]}
                  onChange={(e) => handleChange(i, e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={t('fields.word', { index: i + 1 })}
                  className={`${s.input} ${filled ? s.inputFilled : ''}`}
                />
              </div>
            );
          })}
        </div>

        {error && <p className={s.error}>{error.message}</p>}

        {canShowServerConfig && !showServerConfig && (
          <button type="button" className={s.serverLink} onClick={openServerConfig}>
            {t('actions.changeServer')}
          </button>
        )}

        {canShowServerConfig && showServerConfig && (
          <div className={s.serverPanel}>
            <p className={s.serverMeta}>
              {t('server.current', {
                endpoint: formatEndpoint(getApiBaseUrl(), t('server.sameDomain')),
              })}
            </p>
            <p className={s.serverMeta}>
              {t('server.default', {
                endpoint: formatEndpoint(getDefaultApiBaseUrl(), t('server.sameDomain')),
              })}
            </p>
            <input
              className={s.serverInput}
              type="text"
              value={serverValue}
              onChange={(e) => setServerValue(e.target.value)}
              placeholder={t('server.placeholder')}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
            {serverError && <p className={s.serverError}>{serverError}</p>}
            <div className={s.serverActions}>
              <button type="button" className={s.serverBtnPrimary} onClick={saveServer}>
                {t('actions.saveServer')}
              </button>
              <button type="button" className={s.serverBtnGhost} onClick={restoreDefaultServer}>
                {t('actions.useDefault')}
              </button>
              <button type="button" className={s.serverBtnGhost} onClick={closeServerConfig}>
                {t('actions.cancel')}
              </button>
            </div>
          </div>
        )}

        {!showServerConfig && serverHint && <p className={s.serverHint}>{serverHint}</p>}

        <Button onClick={handleSubmit} disabled={!allFilled || loading}>
          {loading ? t('actions.entering') : t('actions.enter')}
        </Button>
      </div>

      <div className={s.bottom}>
        <div className={s.localePill} role="radiogroup" aria-label={tc('language.title')}>
          <button
            type="button"
            role="radio"
            aria-checked={locale === 'pt-BR'}
            className={`${s.localeOption} ${locale === 'pt-BR' ? s.localeOptionActive : ''}`}
            onClick={() => handleLocaleChange('pt-BR')}
          >
            {tc('language.pt')}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={locale === 'en-US'}
            className={`${s.localeOption} ${locale === 'en-US' ? s.localeOptionActive : ''}`}
            onClick={() => handleLocaleChange('en-US')}
          >
            {tc('language.en')}
          </button>
        </div>
        <p className={s.tagline}>{t('tagline')}</p>
      </div>
    </div>
  );
}
