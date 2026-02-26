import Icon from '../ui/Icon.jsx';
import s from './ReferencePicker.module.css';

/**
 * Shows search results only. Search input is managed by the parent (Composer).
 */
export default function ReferencePicker({ results, selectedRefs, addRef }) {
  if (results.length === 0) return null;

  return (
    <div className={s.results}>
      {results.map(group => (
        <div key={group.type} className={s.group}>
          <div className={s.groupLabel}>{group.label}</div>
          {group.items.slice(0, 5).map(item => {
            const alreadySelected = selectedRefs.some(r => r.id === item.id);
            return (
              <button
                key={item.id}
                type="button"
                className={`${s.resultItem} ${alreadySelected ? s.disabled : ''}`}
                onClick={() => !alreadySelected && addRef(item)}
                disabled={alreadySelected}
              >
                <span className={s.resultLabel}>
                  {item.content.emoji && <span className={s.emoji}>{item.content.emoji}</span>}
                  {item.type === 'tag' ? '#' : ''}{item.content.title || item.content.name || item.content.label}
                </span>
                {!alreadySelected && <Icon name="plus" size={14} color="var(--leaf)" />}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
