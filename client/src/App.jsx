import { DbProvider } from './hooks/useDb.jsx';
import { AuthProvider, useAuth } from './hooks/useAuth.jsx';
import Onboard from './pages/Onboard.jsx';
import Profile from './pages/Profile.jsx';

function AppContent() {
  const { token, person, isNew } = useAuth();

  // Não logado → Onboarding
  if (!token) {
    return <Onboard />;
  }

  // Logado mas perfil novo (sem nome) → Profile
  if (isNew || !person?.name) {
    return <Profile onDone={() => {}} />;
  }

  // Logado → Placeholder (será substituído pela shell de navegação na Etapa 3)
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', minHeight: '100vh',
      fontFamily: 'var(--font-body)', color: 'var(--ink)',
      background: 'var(--bg)', padding: '2rem', textAlign: 'center',
    }}>
      <h1 style={{
        fontFamily: 'var(--font-serif)', fontSize: 32, fontWeight: 700, margin: '0 0 8px',
      }}>
        <span style={{ color: 'var(--leaf)' }}>Lab</span>
        <span style={{ color: 'var(--clay)' }}>Lab</span>
      </h1>
      <p style={{
        fontFamily: 'var(--font-body)', fontSize: 16, color: 'var(--ink-soft)',
        marginBottom: 8,
      }}>Olá, {person.name}!</p>
      <p style={{
        fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-light)',
      }}>Navegação em breve (Etapa 3)</p>
    </div>
  );
}

export default function App() {
  return (
    <DbProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </DbProvider>
  );
}
