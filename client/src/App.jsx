export default function App() {
  return (
    <div className="app">
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        fontFamily: 'var(--font-body)',
        color: 'var(--ink)',
        background: 'var(--bg)',
        padding: '2rem',
        textAlign: 'center',
      }}>
        <p style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
          letterSpacing: 3,
          textTransform: 'uppercase',
          color: 'var(--ink-muted)',
          marginBottom: 12,
        }}>bem-vindo ao</p>
        <h1 style={{
          fontFamily: 'var(--font-serif)',
          fontSize: 48,
          fontWeight: 700,
          margin: 0,
          lineHeight: 1.1,
        }}>
          <span style={{ color: 'var(--leaf)' }}>Lab</span>
          <span style={{ color: 'var(--clay)' }}>Lab</span>
        </h1>
        <p style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 11,
          color: 'var(--ink-light)',
          letterSpacing: 1,
          marginTop: 16,
        }}>tecnologia · agroecologia · cultura hacker</p>
      </div>
    </div>
  );
}
