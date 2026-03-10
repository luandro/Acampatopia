import { BrowserRouter, MemoryRouter, Routes, Route, Navigate } from 'react-router-dom';
import { DbProvider } from './hooks/useDb.jsx';
import { AuthProvider, useAuth } from './hooks/useAuth.jsx';
import { SyncProvider, useSyncContext } from './contexts/SyncContext.jsx';
import AppShell from './components/layout/AppShell.jsx';
import Onboard from './pages/Onboard.jsx';
import Profile from './pages/Profile.jsx';
import Agenda from './pages/Agenda.jsx';
import Atividade from './pages/Atividade.jsx';
import NovaAtividade from './pages/NovaAtividade.jsx';
import EditarAtividade from './pages/EditarAtividade.jsx';
import Registros from './pages/Registros.jsx';
import Thread from './pages/Thread.jsx';
import Caderno from './pages/Caderno.jsx';
import Rodas from './pages/Rodas.jsx';
import RodaDetalhe from './pages/RodaDetalhe.jsx';
import NovaRoda from './pages/NovaRoda.jsx';
import EditarRoda from './pages/EditarRoda.jsx';
import Gente from './pages/Gente.jsx';
import Pessoa from './pages/Pessoa.jsx';
import Chat from './pages/Chat.jsx';
import Mapa from './pages/Mapa.jsx';
import Topico from './pages/Topico.jsx';
import Espaco from './pages/Espaco.jsx';
import DesignShowcase from './pages/DesignShowcase.jsx';
import BootstrapLoader from './components/ui/BootstrapLoader.jsx';

function AppRoutes() {
  const { token } = useAuth();

  if (!token) return <Onboard />;

  return (
    <SyncProvider>
      <AuthenticatedApp />
    </SyncProvider>
  );
}

function AuthenticatedApp() {
  const { initialLoading, initialLoadStatus, error, retry } = useSyncContext();
  const { logout, isNew, person } = useAuth();

  if (initialLoading || error) {
    return <BootstrapLoader status={initialLoadStatus} error={error} onRetry={retry} onLogout={logout} />;
  }

  if (isNew || !person?.name) {
    return (
      <MemoryRouter>
        <Profile onDone={() => {}} />
      </MemoryRouter>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/design" element={<DesignShowcase />} />
        <Route element={<AppShell />}>
          <Route path="/agenda" element={<Agenda />} />
          <Route path="/atividade/nova" element={<NovaAtividade />} />
          <Route path="/atividade/:id/editar" element={<EditarAtividade />} />
          <Route path="/atividade/:id" element={<Atividade />} />
          <Route path="/caderno" element={<Registros />} />
          <Route path="/thread/:postId" element={<Thread />} />
          <Route path="/caderno/pessoal" element={<Caderno />} />
          <Route path="/rodas" element={<Rodas />} />
          <Route path="/rodas/nova" element={<NovaRoda />} />
          <Route path="/rodas/:nodeId/editar" element={<EditarRoda />} />
          <Route path="/rodas/:nodeId" element={<RodaDetalhe />} />
          <Route path="/gente" element={<Gente />} />
          <Route path="/gente/:personId" element={<Pessoa />} />
          <Route path="/perfil" element={<Profile edit />} />
          <Route path="/chat/:personId" element={<Chat />} />
          <Route path="/topicos/:tagId" element={<Topico />} />
          <Route path="/espaco/:spaceId" element={<Espaco />} />
          <Route path="/mapa" element={<Mapa />} />
          <Route path="/" element={<Navigate to="/rodas" replace />} />
          <Route path="*" element={<Navigate to="/rodas" replace />} />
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
