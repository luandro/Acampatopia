import s from './Dropdown.module.css';

const colorMap = {
  leaf: { bg: 'var(--leaf-bg)', fg: 'var(--leaf)' },
  clay: { bg: 'var(--clay-light)', fg: 'var(--clay)' },
  blue: { bg: 'var(--blue-bg)', fg: 'var(--blue)' },
  red: { bg: 'var(--red-bg)', fg: 'var(--red)' },
  gold: { bg: 'var(--gold-bg)', fg: 'var(--gold)' },
  purple: { bg: 'rgba(139,110,153,0.15)', fg: '#8B6E99' },
  sand: { bg: 'var(--sand)', fg: 'var(--soil-mid)' },
};

function defaultItemKey(item) {
  if (item == null) return '';
  if (typeof item === 'object') {
    if (item.id != null) return String(item.id);
    if (item.value != null) return String(item.value);
    if (item.key != null) return String(item.key);
  }
  return String(item);
}

function defaultItemLabel(item) {
  if (item == null) return '';
  if (typeof item === 'object') {
    return String(item.label ?? item.name ?? item.title ?? defaultItemKey(item));
  }
  return String(item);
}

export default function Dropdown({
  open,
  setOpen,
  items,
  selected,
  onSelect,
  align = 'left',
  color = 'clay',
  multi = false,
  getItemKey,
  getItemLabel,
}) {
  if (!open) return null;
  const c = colorMap[color] || colorMap.clay;
  const keyOf = (item) => String((getItemKey || defaultItemKey)(item));
  const labelOf = (item) => String((getItemLabel || defaultItemLabel)(item));
  const selectedSet = multi
    ? new Set((selected || []).map(sel => keyOf(sel)))
    : null;
  const isSelected = (item) => {
    const itemKey = keyOf(item);
    if (multi) return selectedSet.has(itemKey);
    if (selected == null) return false;
    if (typeof selected === 'object') return keyOf(selected) === itemKey;
    return String(selected) === itemKey;
  };
  return <>
    <div className={s.backdrop} onClick={() => setOpen(false)} />
    <div className={`${s.menu} ${align === 'right' ? s.alignRight : s.alignLeft}`}>
      {items.map(item => (
        <button
          key={keyOf(item)}
          className={`${s.item} ${isSelected(item) ? s.itemActive : ''}`}
          style={{
            background: isSelected(item) ? c.bg : undefined,
            color: isSelected(item) ? c.fg : undefined,
          }}
          onClick={() => { onSelect(item); if (!multi) setOpen(false); }}
        >{labelOf(item)}</button>
      ))}
    </div>
  </>;
}
