import { useLocation, useNavigate } from 'react-router-dom';
import Icon from '../ui/Icon.jsx';
import { useHasUnread } from '../../hooks/useHasUnread.js';
import s from './Nav.module.css';

const tabs = [
  { path: '/rodas', icon: 'hash', label: 'Rodas' },
  { path: '/caderno', icon: 'board', label: 'Caderno' },
  { path: '/agenda', icon: 'calendar', label: 'Agenda' },
  { path: '/gente', icon: 'people', label: 'Gente' },
  { path: '/mapa', icon: 'map', label: 'Mapa' },
];

export default function Nav() {
  const location = useLocation();
  const navigate = useNavigate();
  const hasUnreadMessages = useHasUnread();

  const isActive = (tabPath) => {
    if (tabPath === '/agenda') {
      return location.pathname.startsWith('/agenda') || location.pathname.startsWith('/atividade');
    }
    if (tabPath === '/caderno') {
      return location.pathname.startsWith('/caderno') || location.pathname.startsWith('/thread');
    }
    if (tabPath === '/gente') {
      return location.pathname.startsWith('/gente') || location.pathname.startsWith('/chat') || location.pathname.startsWith('/perfil');
    }
    return location.pathname.startsWith(tabPath);
  };

  return (
    <nav className={s.nav}>
      {tabs.map(t => {
        const on = isActive(t.path);
        const hasUnread = t.path === '/gente' && hasUnreadMessages;
        return (
          <button
            key={t.path}
            className={`${s.tab} ${on ? s.active : ''}`}
            onClick={() => navigate(t.path)}
          >
            <span className={s.icon}>
              <Icon name={t.icon} size={22} color={on ? 'var(--soil)' : 'var(--ink)'} />
              {hasUnread && <span className={s.dot} />}
            </span>
            <span className={s.label}>{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
