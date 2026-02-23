import { useNavigate } from 'react-router-dom';
import Icon from '../ui/Icon.jsx';
import s from './BackButton.module.css';

export default function BackButton({ to, label = 'Voltar' }) {
  const navigate = useNavigate();
  return (
    <button className={s.back} onClick={() => to ? navigate(to) : navigate(-1)}>
      <Icon name="back" size={20} color="var(--ink-muted)" />
      {label}
    </button>
  );
}
