import { useState } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import Button from '../components/ui/Button.jsx';
import s from './Onboard.module.css';

export default function Onboard() {
  const { login } = useAuth();
  const [name, setName] = useState('');
  const [words, setWords] = useState(['', '']);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const allFilled = name.trim().length > 0 && words.every(w => w.trim().length > 0);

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
      await login(name, words[0], words[1]);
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
              onChange={e => { setName(e.target.value); setError(null); }}
              onKeyDown={handleKeyDown}
              placeholder="seu nome"
              autoFocus
              className={`${s.input} ${name.trim().length > 0 ? s.inputFilled : ''}`}
            />
          </div>
          {[0, 1].map(i => {
            const filled = words[i].trim().length > 0;
            return (
              <div key={i} className={s.fieldInner}>
                <span className={s.fieldLabel}>palavra {i + 1}</span>
                <input
                  type="text"
                  value={words[i]}
                  onChange={e => handleChange(i, e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={`palavra ${i + 1}`}
                  className={`${s.input} ${filled ? s.inputFilled : ''}`}
                />
              </div>
            );
          })}
        </div>

        {error && <p className={s.error}>{error}</p>}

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
