import { useState } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import Button from '../components/ui/Button.jsx';
import s from './Onboard.module.css';

const labels = ['flora', 'fauna'];

export default function Onboard() {
  const { login } = useAuth();
  const [words, setWords] = useState(['', '']);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const allFilled = words.every(w => w.trim().length > 0);

  const handleChange = (i, value) => {
    setWords(prev => {
      const next = [...prev];
      next[i] = value;
      return next;
    });
    setError(null);
  };

  const handleSubmit = async () => {
    if (!allFilled || loading) return;
    setLoading(true);
    setError(null);
    try {
      await login(words[0], words[1]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSubmit();
  };

  return (
    <div className={s.page}>
      <div className={s.header}>
        <p className={s.welcome}>bem-vindo ao</p>
        <h1 className={s.logo}>
          <span className="color-leaf">Lab</span>
          <span className="color-clay">Lab</span>
        </h1>
        <p className={s.subtitle}>acampamento</p>
      </div>

      <p className={s.instructions}>Digite as 2 palavras que você recebeu</p>

      <div className={s.fields}>
        {[0, 1].map(i => {
          const filled = words[i].trim().length > 0;
          return (
            <div key={i} className={s.field}>
              <div className={`${s.check} ${filled ? s.checkDone : s.checkPending}`}>
                {filled ? '✓' : i + 1}
              </div>
              <div className={s.fieldInner}>
                <span className={s.fieldLabel}>{labels[i]}</span>
                <input
                  type="text"
                  value={words[i]}
                  onChange={e => handleChange(i, e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={labels[i]}
                  autoFocus={i === 0}
                  className={`${s.input} ${filled ? s.inputFilled : ''}`}
                />
              </div>
            </div>
          );
        })}
      </div>

      {error && <p className={s.error}>{error}</p>}

      <Button onClick={handleSubmit} disabled={!allFilled || loading}>
        {loading ? 'Entrando...' : 'Entrar'}
      </Button>

      <p className={s.tagline}>tecnologia · agroecologia · cultura hacker</p>
    </div>
  );
}
