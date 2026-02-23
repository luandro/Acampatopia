import { useState } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';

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
    <div style={{
      flex: 1, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '40px 28px', minHeight: '100vh',
    }}>
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <p style={{
          fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 3,
          color: 'var(--ink-muted)', textTransform: 'uppercase', marginBottom: 14,
        }}>bem-vindo ao</p>
        <h1 style={{
          margin: 0, fontFamily: 'var(--font-serif)', fontSize: 42, fontWeight: 700,
          lineHeight: 1.1, letterSpacing: -1,
        }}>
          <span style={{ color: 'var(--leaf)' }}>Lab</span>
          <span style={{ color: 'var(--clay)' }}>Lab</span>
        </h1>
        <p style={{
          margin: '8px 0 0', fontFamily: 'var(--font-body)', fontSize: 13,
          color: 'var(--ink-muted)',
        }}>acampamento</p>
      </div>

      <p style={{
        fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--ink-soft)',
        textAlign: 'center', lineHeight: 1.5, margin: '0 0 20px',
      }}>Digite as 2 palavras que você recebeu</p>

      <div style={{
        width: '100%', maxWidth: 280,
        display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 28,
      }}>
        {[0, 1].map(i => {
          const filled = words[i].trim().length > 0;
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                background: filled ? 'var(--leaf)' : 'var(--white)',
                border: filled ? 'none' : '1.5px solid var(--sand-mid)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700,
                color: filled ? 'var(--white)' : 'var(--ink-muted)',
                transition: 'all 0.2s',
              }}>
                {filled ? '✓' : i + 1}
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1,
                  color: 'var(--ink-muted)', textTransform: 'uppercase',
                }}>{labels[i]}</span>
                <input
                  type="text"
                  value={words[i]}
                  onChange={e => handleChange(i, e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={labels[i]}
                  autoFocus={i === 0}
                  style={{
                    padding: '12px 16px', borderRadius: 12,
                    background: 'var(--white)',
                    border: `2px solid ${filled ? 'var(--leaf)' : 'var(--sand)'}`,
                    fontFamily: 'var(--font-body)', fontSize: 16,
                    fontWeight: filled ? 600 : 400,
                    color: 'var(--soil)',
                    outline: 'none',
                    transition: 'border-color 0.2s',
                  }}
                  onFocus={e => e.target.style.borderColor = 'var(--soil)'}
                  onBlur={e => e.target.style.borderColor = filled ? 'var(--leaf)' : 'var(--sand)'}
                />
              </div>
            </div>
          );
        })}
      </div>

      {error && (
        <p style={{
          fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--red)',
          marginBottom: 16, textAlign: 'center',
        }}>{error}</p>
      )}

      <button
        onClick={handleSubmit}
        disabled={!allFilled || loading}
        style={{
          padding: '15px 56px', background: 'var(--soil)', color: 'var(--bg)',
          borderRadius: 14, fontFamily: 'var(--font-body)', fontSize: 15,
          fontWeight: 600, cursor: allFilled ? 'pointer' : 'default',
          opacity: allFilled ? 1 : 0.4,
          border: 'none', transition: 'opacity 0.2s',
        }}
      >{loading ? 'Entrando...' : 'Entrar'}</button>

      <p style={{
        fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-light)',
        letterSpacing: 1, marginTop: 24,
      }}>tecnologia · agroecologia · cultura hacker</p>
    </div>
  );
}
