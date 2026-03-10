import { useState, useRef, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon.jsx';
import ReferencePicker from './ReferencePicker.jsx';
import ReferenceChip from './ReferenceChip.jsx';
import { useReferencePicker } from '../../hooks/useReferencePicker.js';
import { POST_TYPES } from 'shared/types.js';
import s from './Composer.module.css';

/**
 * Composer component for creating/editing posts and replies.
 * mode='root' — full composer with type, visibility, references
 * mode='reply' — simple text input
 * mode='edit' — inline edit (pre-populated, no visibility toggle)
 *
 * initialValues — { text, postType, refs[] } for edit mode
 * onCancel — callback for edit mode cancel
 * hideTypePills — hide type selector (e.g. for replies)
 */
const VISIBLE_LIMIT = 5;

// Glass-style rgba backgrounds per type (matches filter pill pattern)
const TYPE_GLASS = {
  note:     { bg: 'rgba(138,130,120,0.18)', border: 'rgba(138,130,120,0.15)' },
  moment:   { bg: 'rgba(198,125,74,0.18)',  border: 'rgba(198,125,74,0.15)' },
  idea:     { bg: 'rgba(200,155,42,0.18)',  border: 'rgba(200,155,42,0.15)' },
  question: { bg: 'rgba(91,127,166,0.18)',  border: 'rgba(91,127,166,0.15)' },
  tip:      { bg: 'rgba(74,124,89,0.18)',   border: 'rgba(74,124,89,0.15)' },
};

function TypeSegmented({ postType, onSelect }) {
  const [showAll, setShowAll] = useState(false);

  // Ensure active type is always among visible items
  const visibleTypes = useMemo(() => {
    const activeIdx = POST_TYPES.findIndex(t => t.key === postType);
    if (activeIdx < VISIBLE_LIMIT || showAll) return POST_TYPES;
    // Swap the active type into the visible set (replace the last visible)
    const result = [...POST_TYPES];
    const tmp = result[VISIBLE_LIMIT - 1];
    result[VISIBLE_LIMIT - 1] = result[activeIdx];
    result[activeIdx] = tmp;
    return result;
  }, [postType, showAll]);

  const hasOverflow = POST_TYPES.length > VISIBLE_LIMIT;
  const displayed = showAll ? visibleTypes : visibleTypes.slice(0, VISIBLE_LIMIT);

  return (
    <div className={s.typeSegmented}>
      {displayed.map(t => {
        const active = postType === t.key;
        return (
          <button
            key={t.key}
            type="button"
            className={`${s.typeSeg} ${active ? s.typeSegActive : ''}`}
            style={active ? {
              background: (TYPE_GLASS[t.key] || {}).bg,
              borderColor: (TYPE_GLASS[t.key] || {}).border,
              color: t.color,
            } : undefined}
            onClick={() => { onSelect(t.key); setShowAll(false); }}
          >
            <Icon name={t.icon} size={13} color={active ? t.color : 'var(--ink-light)'} />
            {active && <span>{t.label}</span>}
          </button>
        );
      })}
      {hasOverflow && !showAll && (
        <button
          type="button"
          className={s.typeSegMore}
          onClick={() => setShowAll(true)}
        >
          +{POST_TYPES.length - VISIBLE_LIMIT}
        </button>
      )}
    </div>
  );
}

export default function Composer({
  mode = 'root',
  onSubmit,
  onCancel,
  placeholder,
  forcePrivate = false,
  defaultPrivate = false,
  initialValues,
  hideTypePills = false,
  noPadding = false,
  collapseOnBlur,
  openAndFocusSignal,
}) {
  const { t } = useTranslation('registros');
  const isEdit = mode === 'edit';
  const shouldCollapseOnBlur = collapseOnBlur ?? (mode === 'root');
  const [expanded, setExpanded] = useState(isEdit);
  const [text, setText] = useState(initialValues?.text || '');
  const [postType, setPostType] = useState(initialValues?.postType || 'note');
  const [isPrivate, setIsPrivate] = useState(forcePrivate || defaultPrivate);
  const [showRefs, setShowRefs] = useState(false);
  const [selectedRefs, setSelectedRefs] = useState(initialValues?.refs || []);
  const { searchText, setSearchText, results } = useReferencePicker();
  const textareaRef = useRef(null);
  const refInputRef = useRef(null);
  const refResultsRef = useRef(null);
  const refSearchRef = useRef(null);
  const rootWrapRef = useRef(null);

  const isReply = mode === 'reply';

  // Sync defaultPrivate when it changes externally
  useEffect(() => {
    if (!forcePrivate) setIsPrivate(defaultPrivate);
  }, [defaultPrivate, forcePrivate]);

  useEffect(() => {
    if ((expanded || isEdit) && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [expanded, isEdit]);

  // Allow parent pages (e.g. FAB action) to open and focus composer programmatically.
  useEffect(() => {
    if (mode !== 'root' || isEdit || isReply || openAndFocusSignal == null) return;
    setExpanded(true);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      try {
        el.focus({ preventScroll: true });
      } catch {
        el.focus();
      }
    });
  }, [openAndFocusSignal, mode, isEdit, isReply]);

  // Focus ref input when opening picker
  useEffect(() => {
    if (showRefs && refInputRef.current) {
      refInputRef.current.focus();
    }
  }, [showRefs]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [text]);

  // Click outside to close ref picker
  useEffect(() => {
    if (!showRefs) return;
    const handleClickOutside = (e) => {
      const inResults = refResultsRef.current?.contains(e.target);
      const inSearch = refSearchRef.current?.contains(e.target);
      if (!inResults && !inSearch) {
        setShowRefs(false);
        setSearchText('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showRefs, setSearchText]);

  // Collapse on blur (click outside) — preserves text/refs
  useEffect(() => {
    if (!shouldCollapseOnBlur || !expanded || isEdit || isReply) return;
    const handleClickOutside = (e) => {
      if (rootWrapRef.current && !rootWrapRef.current.contains(e.target)) {
        setExpanded(false);
        setShowRefs(false);
        setSearchText('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [shouldCollapseOnBlur, expanded, isEdit, isReply, setSearchText]);

  const addRef = (item) => {
    setSelectedRefs(prev => {
      if (prev.some(r => r.id === item.id)) return prev;
      return [...prev, item];
    });
    setSearchText('');
  };

  const removeRef = (id) => {
    setSelectedRefs(prev => prev.filter(r => r.id !== id));
  };

  const closeRefs = () => {
    setShowRefs(false);
    setSearchText('');
  };

  const handleSubmit = () => {
    if (!text.trim()) return;
    const referenceIds = selectedRefs.map(r => r.id);
    if (isReply) {
      onSubmit({ text, referenceIds });
    } else {
      onSubmit({ text, postType, isPrivate: forcePrivate || isPrivate, referenceIds });
    }
    if (!isEdit) {
      setText('');
      setPostType('note');
      setIsPrivate(forcePrivate || defaultPrivate);
      setSelectedRefs([]);
      setShowRefs(false);
      setSearchText('');
      setExpanded(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const reset = () => {
    setExpanded(false);
    setText('');
    setPostType('note');
    setIsPrivate(forcePrivate || defaultPrivate);
    setSelectedRefs([]);
    setShowRefs(false);
    setSearchText('');
  };

  // ── Reply mode ──
  if (isReply) {
    return (
      <>
        {/* Sugestões no topo */}
        {showRefs && (
          <div className={s.replyPickerWrap}>
            <div ref={refResultsRef}>
              <ReferencePicker results={results} selectedRefs={selectedRefs} addRef={addRef} />
            </div>
            <div className={s.refSearchRow} ref={refSearchRef}>
              <Icon name="link" size={14} color="var(--ref-fg)" />
              <input
                ref={refInputRef}
                className={s.refInput}
                type="text"
                placeholder={t('composer.referencePlaceholder')}
                value={searchText}
                onChange={e => setSearchText(e.target.value)}
              />
              <button type="button" className={s.refCloseBtn} onClick={closeRefs} aria-label={t('composer.closeAria')}>
                <Icon name="x" size={14} color="var(--ink-muted)" />
              </button>
            </div>
          </div>
        )}
        {/* Input no meio */}
        <div className={s.replyWrap}>
          <button
            type="button"
            className={s.replyLinkBtn}
            onClick={() => setShowRefs(v => !v)}
            aria-label={t('composer.connectAria')}
          >
            <Icon name="link" size={16} color={showRefs ? 'var(--ref-fg)' : 'var(--ink-light)'} />
          </button>
          <textarea
            ref={textareaRef}
            className={s.replyInput}
            placeholder={placeholder || t('composer.replyPlaceholder')}
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
          />
          <button
            className={s.sendBtn}
            onClick={handleSubmit}
            disabled={!text.trim()}
          >
            <Icon name="send" size={16} color="var(--bg)" />
          </button>
        </div>
        {/* Pills embaixo */}
        {selectedRefs.length > 0 && (
          <div className={s.replyRefsRow}>
            {selectedRefs.map(item => (
              <ReferenceChip key={item.id} item={item} removable onRemove={removeRef} />
            ))}
          </div>
        )}
      </>
    );
  }

  // ── Root mode collapsed ──
  if (!expanded) {
    const hasDraft = text.trim().length > 0;
    return (
      <div className={noPadding ? undefined : s.collapsedWrap}>
        <button className={`${s.collapsed} ${hasDraft ? s.collapsedDraft : ''}`} onClick={() => setExpanded(true)}>
          <span className={hasDraft ? s.collapsedPreview : s.collapsedText}>
            {hasDraft ? text.trim() : (placeholder || t('composer.collapsedPlaceholder'))}
          </span>
        </button>
      </div>
    );
  }

  const handleEditKeyDown = isEdit ? (e) => {
    if (e.key === 'Escape') { reset(); onCancel?.(); return; }
    handleKeyDown(e);
  } : handleKeyDown;

  const handleCancelClick = () => {
    reset();
    if (isEdit) onCancel?.();
  };

  // ── Shared content for root / edit ──
  const content = (
    <>
      {!isEdit && (forcePrivate ? (
        <div className={s.visibilityRow}>
          <Icon name="eye" size={11} color="var(--clay)" />
          <span className={s.visibilityText} style={{ color: 'var(--clay)' }}>{t('composer.onlyYouSee')}</span>
        </div>
      ) : (
        <button
          type="button"
          className={`${s.visibilityRow} ${isPrivate ? s.visibilityRowPrivate : ''}`}
          onClick={() => setIsPrivate(v => !v)}
        >
          <Icon name="eye" size={11} color={isPrivate ? 'var(--clay)' : 'var(--ref-fg)'} />
          <span className={s.visibilityText} style={{ color: isPrivate ? 'var(--clay)' : 'var(--ref-fg)' }}>
            {isPrivate ? t('composer.onlyYouSee') : t('composer.visibleToAll')}
          </span>
          <span className={s.visibilitySwap}>⇄</span>
        </button>
      ))}

      <textarea
        ref={textareaRef}
        className={s.textarea}
        placeholder={isEdit ? undefined : t('composer.expandedPlaceholder')}
        value={text}
        onChange={e => setText(e.target.value)}
        onKeyDown={handleEditKeyDown}
        rows={isEdit ? 1 : 2}
      />

      {selectedRefs.length > 0 && (
        <div className={s.selectedRefs}>
          {selectedRefs.map(item => (
            <ReferenceChip key={item.id} item={item} removable onRemove={removeRef} />
          ))}
        </div>
      )}

      <div className={s.actions}>
        {showRefs ? (
          <div className={s.refSearchInline} ref={refSearchRef}>
            <Icon name="link" size={13} color="var(--ref-fg)" />
            <input
              ref={refInputRef}
              className={s.refInput}
              type="text"
              placeholder={t('composer.referencePlaceholder')}
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
            />
            <button type="button" className={s.refCloseBtn} onClick={closeRefs} aria-label={t('composer.closeAria')}>
              <Icon name="x" size={14} color="var(--ink-muted)" />
            </button>
          </div>
        ) : (
          <button type="button" className={s.linkBtn} onClick={() => setShowRefs(true)}>
            <Icon name="link" size={13} color="var(--ink-light)" />
            {t('composer.connect')}
          </button>
        )}
      </div>

      {showRefs ? (
        <div ref={refResultsRef}>
          <ReferencePicker results={results} selectedRefs={selectedRefs} addRef={addRef} />
        </div>
      ) : (
        <div className={s.bottomRow}>
          {!hideTypePills && (
            <TypeSegmented postType={postType} onSelect={setPostType} />
          )}
          <div className={s.actionsRight}>
            <button type="button" className={s.cancelBtn} onClick={handleCancelClick}>
              {t('composer.cancel')}
            </button>
            <button className={s.submitBtn} onClick={handleSubmit} disabled={!text.trim()} aria-label={isEdit ? t('composer.saveAria') : t('composer.registerAria')}>
              <Icon name="check" size={18} color="var(--bg)" />
            </button>
          </div>
        </div>
      )}
    </>
  );

  // Edit: sem wrapper, PostCard já fornece o container
  if (isEdit) return content;

  // Root: wrapper com padding + card styling
  return (
    <div className={noPadding ? undefined : s.rootWrap} ref={rootWrapRef}>
      <div className={s.root}>{content}</div>
    </div>
  );
}
