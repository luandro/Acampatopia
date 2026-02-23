import { useId } from 'react';
import s from './Input.module.css';

export default function Input({ label, className, ...props }) {
  const autoId = useId();
  const inputId = props.id || autoId;
  return (
    <div className={`${s.wrap} ${className || ''}`}>
      {label && <label className={s.label} htmlFor={inputId}>{label}</label>}
      <input className={s.input} id={inputId} {...props} />
    </div>
  );
}
