import { useEffect, useState } from 'react';
import { HEADER_SIZES, HEADER_SIZE_CHANGE_EVENT, readHeaderSize } from '../../config/header.js';
import s from './TopBar.module.css';

export default function TopBar({ title, sub, right, compact, collapsed, onTitleClick }) {
  const [headerSize, setHeaderSize] = useState(() => readHeaderSize());

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleHeaderSizeChange = (event) => {
      const next = event?.detail;
      if (next) {
        setHeaderSize(next);
        return;
      }
      setHeaderSize(readHeaderSize());
    };
    window.addEventListener(HEADER_SIZE_CHANGE_EVENT, handleHeaderSizeChange);
    return () => window.removeEventListener(HEADER_SIZE_CHANGE_EVENT, handleHeaderSizeChange);
  }, []);

  const forceCollapsed = headerSize === HEADER_SIZES.COMPACT;
  const isCollapsed = forceCollapsed || collapsed;
  const cls = [s.topbar, compact && s.compact, isCollapsed && s.collapsed].filter(Boolean).join(' ');

  return (
    <div className={cls}>
      <div className={s.row}>
        <div className={s.left}>
          <h1 className={s.title} onClick={onTitleClick}>{title}</h1>
          {sub && <p className={s.sub}>{sub}</p>}
        </div>
        {right}
      </div>
    </div>
  );
}
