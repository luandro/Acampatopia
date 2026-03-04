import { useNavigate } from 'react-router-dom';
import Icon from '../ui/Icon.jsx';
import s from './BackButton.module.css';

export default function BackButton({ label = 'Voltar' }) {
  const navigate = useNavigate();
  const handleClick = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/agenda');
    }
  };
  return (
    <button className={s.back} onClick={handleClick}>
      <Icon name="back" size={20} color="var(--ink-muted)" />
      {label}
    </button>
  );
}
