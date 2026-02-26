import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { DbProvider } from './hooks/useDb.jsx';
import { AuthProvider, useAuth } from './hooks/useAuth.jsx';
import { SyncProvider, useSyncContext } from './contexts/SyncContext.jsx';
import AppShell from './components/layout/AppShell.jsx';
import Onboard from './pages/Onboard.jsx';
import Profile from './pages/Profile.jsx';
import Agenda from './pages/Agenda.jsx';
import Atividade from './pages/Atividade.jsx';
import Registros from './pages/Registros.jsx';
import Thread from './pages/Thread.jsx';
import Caderno from './pages/Caderno.jsx';
import Rodas from './pages/Rodas.jsx';
import Gente from './pages/Gente.jsx';
import Pessoa from './pages/Pessoa.jsx';
import Chat from './pages/Chat.jsx';
import Mapa from './pages/Mapa.jsx';

function AppRoutes() {
  const { token, person, isNew } = useAuth();

  if (!token) return <Onboard />;
  if (isNew || !person?.name) return <Profile onDone={() => {}} />;

  return (
    <SyncProvider>
      <AuthenticatedApp />
    </SyncProvider>
  );
}

function AuthenticatedApp() {
  const { initialLoading, error, retry } = useSyncContext();

  if (initialLoading) {
    return (
      <div className="flex-1 flex-center" style={{ minHeight: '100vh' }}>
        <p className="color-ink-muted text-base">Carregando dados...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex-center flex-col gap-md" style={{ minHeight: '100vh' }}>
        <p className="color-ink-muted text-base">Não foi possível carregar os dados.</p>
        <p className="color-ink-light text-sm">{error.message}</p>
        <button className="btn-retry" onClick={retry}>Tentar de novo</button>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/agenda" element={<Agenda />} />
          <Route path="/atividade/:id" element={<Atividade />} />
          <Route path="/caderno" element={<Registros />} />
          <Route path="/thread/:postId" element={<Thread />} />
          <Route path="/caderno/pessoal" element={<Caderno />} />
          <Route path="/rodas" element={<Rodas />} />
          <Route path="/gente" element={<Gente />} />
          <Route path="/gente/:personId" element={<Pessoa />} />
          <Route path="/perfil" element={<Profile edit />} />
          <Route path="/chat/:personId" element={<Chat />} />
          <Route path="/mapa" element={<Mapa />} />
          <Route path="/" element={<Navigate to="/agenda" replace />} />
          <Route path="*" element={<Navigate to="/agenda" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <DbProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </DbProvider>
  );
}
