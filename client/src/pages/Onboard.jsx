import { useState } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import {
  getApiBaseUrl,
  getDefaultApiBaseUrl,
  resetApiBaseUrl,
  setApiBaseUrl,
} from '../config/api.js';
import Button from '../components/ui/Button.jsx';
import s from './Onboard.module.css';

const SERVER_ERROR_CODES = new Set(['auth-network', 'auth-server-invalid', 'auth-response-invalid']);

function formatEndpoint(endpoint) {
  return endpoint || 'mesmo domínio do app';
}

export default function Onboard() {
  const { login } = useAuth();
  const [name, setName] = useState('');
  const [words, setWords] = useState(['', '']);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverValue, setServerValue] = useState(() => getApiBaseUrl() || '');
  const [serverError, setServerError] = useState('');
  const [serverHint, setServerHint] = useState('');

  const allFilled = name.trim().length > 0 && words.every((w) => w.trim().length > 0);
  const canShowServerConfig = Boolean(error && SERVER_ERROR_CODES.has(error.code));

  const handleNameChange = (value) => {
    setName(value);
    setError(null);
    setShowServerConfig(false);
    setServerError('');
  };

  const handleChange = (i, value) => {
    setWords((prev) => {
      const next = [...prev];
      next[i] = value;
      return next;
    });
    setError(null);
    setShowServerConfig(false);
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
      setError(err instanceof Error ? err : new Error('Erro ao entrar'));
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
      setServerHint(`Servidor salvo: ${saved}`);
      setServerError('');
      setShowServerConfig(false);
      setError(null);
    } catch (err) {
      setServerError(err.message || 'URL inválida.');
    }
  };

  const restoreDefaultServer = () => {
    resetApiBaseUrl();
    setServerValue(getApiBaseUrl() || '');
    setServerError('');
    setServerHint('Voltando para o servidor padrão do app.');
    setShowServerConfig(false);
    setError(null);
  };

  return (
    <div className={s.page}>
      <div className={s.header}>
        <p className={s.eyebrow}>acampamento</p>
        <h1 className={s.logo}>
          <span className="color-leaf">Lab</span>
          <span className="color-clay">Lab</span>
        </h1>
      </div>

      <div className={s.center}>
        <p className={s.instructions}>Digite seu nome e as 2 palavras que você recebeu</p>

        <div className={s.fields}>
          <div className={s.fieldInner}>
            <span className={s.fieldLabel}>seu nome</span>
            <input
              type="text"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="seu nome"
              autoFocus
              className={`${s.input} ${name.trim().length > 0 ? s.inputFilled : ''}`}
            />
          </div>
          {[0, 1].map((i) => {
            const filled = words[i].trim().length > 0;
            return (
              <div key={i} className={s.fieldInner}>
                <span className={s.fieldLabel}>palavra {i + 1}</span>
                <input
                  type="text"
                  value={words[i]}
                  onChange={(e) => handleChange(i, e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={`palavra ${i + 1}`}
                  className={`${s.input} ${filled ? s.inputFilled : ''}`}
                />
              </div>
            );
          })}
        </div>

        {error && <p className={s.error}>{error.message}</p>}

        {canShowServerConfig && !showServerConfig && (
          <button type="button" className={s.serverLink} onClick={openServerConfig}>
            Trocar servidor
          </button>
        )}

        {canShowServerConfig && showServerConfig && (
          <div className={s.serverPanel}>
            <p className={s.serverMeta}>Atual: {formatEndpoint(getApiBaseUrl())}</p>
            <p className={s.serverMeta}>Padrão: {formatEndpoint(getDefaultApiBaseUrl())}</p>
            <input
              className={s.serverInput}
              type="text"
              value={serverValue}
              onChange={(e) => setServerValue(e.target.value)}
              placeholder="http://192.168.0.10:3000"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
            {serverError && <p className={s.serverError}>{serverError}</p>}
            <div className={s.serverActions}>
              <button type="button" className={s.serverBtnPrimary} onClick={saveServer}>
                Salvar servidor
              </button>
              <button type="button" className={s.serverBtnGhost} onClick={restoreDefaultServer}>
                Usar padrão
              </button>
              <button type="button" className={s.serverBtnGhost} onClick={closeServerConfig}>
                Cancelar
              </button>
            </div>
          </div>
        )}

        {!showServerConfig && serverHint && <p className={s.serverHint}>{serverHint}</p>}

        <Button onClick={handleSubmit} disabled={!allFilled || loading}>
          {loading ? 'Entrando...' : 'Entrar'}
        </Button>
      </div>

      <div className={s.bottom}>
        <p className={s.tagline}>tecnologia · agroecologia · comunidade</p>
      </div>
    </div>
  );
}
