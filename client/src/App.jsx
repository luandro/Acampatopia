import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { DbProvider } from './hooks/useDb.jsx';
import { AuthProvider, useAuth } from './hooks/useAuth.jsx';
import AppShell from './components/layout/AppShell.jsx';
import Onboard from './pages/Onboard.jsx';
import Profile from './pages/Profile.jsx';
import Agenda from './pages/Agenda.jsx';
import Registros from './pages/Registros.jsx';
import Rodas from './pages/Rodas.jsx';
import Gente from './pages/Gente.jsx';
import Mapa from './pages/Mapa.jsx';

function AppRoutes() {
  const { token, person, isNew } = useAuth();

  if (!token) return <Onboard />;
  if (isNew || !person?.name) return <Profile onDone={() => {}} />;

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/agenda" element={<Agenda />} />
          <Route path="/registros" element={<Registros />} />
          <Route path="/rodas" element={<Rodas />} />
          <Route path="/gente" element={<Gente />} />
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
