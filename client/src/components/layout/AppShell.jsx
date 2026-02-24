import { Outlet } from 'react-router-dom';
import Nav from './Nav.jsx';
import SyncIndicator from '../ui/SyncIndicator.jsx';
import s from './AppShell.module.css';

export default function AppShell() {
  return (
    <div className={s.shell}>
      <div className={s.syncBar}>
        <SyncIndicator />
      </div>
      <div className={s.content}>
        <Outlet />
      </div>
      <Nav />
    </div>
  );
}
