import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon.jsx';
import { useHasUnread } from '../../hooks/useHasUnread.js';
import s from './Nav.module.css';

const tabs = [
  { path: '/rodas', icon: 'hash', labelKey: 'tabs.rodas' },
  { path: '/caderno', icon: 'board', labelKey: 'tabs.caderno' },
  { path: '/agenda', icon: 'calendar', labelKey: 'tabs.agenda' },
  { path: '/gente', icon: 'people', labelKey: 'tabs.gente' },
  { path: '/mapa', icon: 'map', labelKey: 'tabs.mapa' },
];

export default function Nav() {
  const { t } = useTranslation('nav');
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
      {tabs.map((tab) => {
        const on = isActive(tab.path);
        const hasUnread = tab.path === '/gente' && hasUnreadMessages;
        return (
          <button
            key={tab.path}
            className={`${s.tab} ${on ? s.active : ''}`}
            onClick={() => navigate(tab.path)}
          >
            <span className={s.icon}>
              <Icon name={tab.icon} size={22} color={on ? 'var(--soil)' : 'var(--ink)'} />
              {hasUnread && <span className={s.dot} />}
            </span>
            <span className={s.label}>{t(tab.labelKey)}</span>
          </button>
        );
      })}
    </nav>
  );
}
