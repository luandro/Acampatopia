import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import BackButton from '../components/layout/BackButton.jsx';
import SectionEditor, { DEFAULT_SECTIONS, SECTION_OPTIONS } from '../components/rodas/SectionEditor.jsx';
import Icon from '../components/ui/Icon.jsx';
import { useRodas } from '../hooks/useRodas.js';
import { normalizeTag } from 'shared/normalize.js';
import { RODA_PALETTE, swatchColor } from '../config/rodaColors.js';
import s from './NovaRoda.module.css';

const EMOJIS = ['🌱', '💻', '🎵', '📸', '🍳', '🔧', '🎨', '📚', '⚡', '🌍', '🧪', '🤝', '♻️', '🏕️', '💡', '🔍'];
const DEFAULT_ACTIVE_SECTIONS = ['conversas', 'registros', 'atividades'];
const DISABLED_CREATE_SECTIONS = new Set(['links']);

export default function NovaRoda() {
  const { t } = useTranslation('rodas');
  const navigate = useNavigate();
  const { createNode, allTags } = useRodas();

  const [emoji, setEmoji] = useState('🌱');
  const [color, setColor] = useState(0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [writePolicy, setWritePolicy] = useState('all');
  const [sectionOrder, setSectionOrder] = useState(DEFAULT_SECTIONS);
  const [sections, setSections] = useState(DEFAULT_ACTIVE_SECTIONS);
  const [sectionWritePolicy, setSectionWritePolicy] = useState(() => (
    Object.fromEntries(DEFAULT_SECTIONS.map((id) => [id, 'all']))
  ));
  const [customSections, setCustomSections] = useState([]);
  const [openSectionConfigId, setOpenSectionConfigId] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [error, setError] = useState('');
  const tagsWrapRef = useRef(null);

  const orderedSections = useMemo(() => {
    const customById = new Map(customSections.map((sec) => [sec.id, sec]));
    return sectionOrder
      .map((id) => {
        const base = SECTION_OPTIONS[id];
        if (base) {
          return {
            id,
            icon: base.icon,
            label: t(base.labelKey),
            desc: t(base.descKey),
            active: sections.includes(id),
            isCustom: false,
            disabled: DISABLED_CREATE_SECTIONS.has(id),
          };
        }
        const custom = customById.get(id);
        if (!custom) return null;
        return {
          id,
          label: custom.label,
          desc: t('form.sectionCustomSoon'),
          icon: 'hashtag',
          active: sections.includes(id),
          isCustom: true,
          disabled: true,
        };
      })
      .filter(Boolean);
  }, [sectionOrder, sections, customSections, t]);

  const tagSuggestions = useMemo(() => {
    const selected = new Set(selectedTags.map((tag) => normalizeTag(tag)));
    const query = normalizeTag(tagInput);
    return allTags
      .filter((tag) => !selected.has(normalizeTag(tag.name)) && (!query || normalizeTag(tag.name).includes(query)))
      .slice(0, 8);
  }, [allTags, selectedTags, tagInput]);
  const exactTagMatch = useMemo(() => {
    const query = normalizeTag(tagInput);
    if (!query) return false;
    return allTags.some((tag) => normalizeTag(tag.name) === query);
  }, [allTags, tagInput]);

  useEffect(() => {
    if (!showTagSuggestions) return;
    const handleClickOutside = (e) => {
      if (tagsWrapRef.current && !tagsWrapRef.current.contains(e.target)) {
        setShowTagSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showTagSuggestions]);

  const toggleSection = (id) => {
    if (DISABLED_CREATE_SECTIONS.has(id) || id.startsWith('custom:')) return;
    setSections((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const moveSection = (id, dir) => {
    setSectionOrder((prev) => {
      const idx = prev.indexOf(id);
      if (idx === -1) return prev;
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const setSectionPolicy = (id, policy) => {
    if (DISABLED_CREATE_SECTIONS.has(id) || id.startsWith('custom:')) return;
    setSectionWritePolicy((prev) => ({ ...prev, [id]: policy === 'admins' ? 'admins' : 'all' }));
  };

  const addTag = (rawName) => {
    const trimmed = (rawName || '').trim();
    if (!trimmed) return;
    const normalized = normalizeTag(trimmed);
    if (!normalized) return;
    setSelectedTags((prev) => {
      if (prev.some((tag) => normalizeTag(tag) === normalized)) return prev;
      return [...prev, trimmed.toLowerCase()];
    });
    setTagInput('');
    setShowTagSuggestions(false);
    setError('');
  };

  const removeTag = (tagName) => {
    const normalized = normalizeTag(tagName);
    setSelectedTags((prev) => prev.filter((tag) => normalizeTag(tag) !== normalized));
  };

  const submit = () => {
    setError('');
    if (!title.trim()) {
      setError(t('errors.titleRequired'));
      return;
    }

    const selectedOrderedSections = sectionOrder.filter(
      (id) => sections.includes(id) && !DISABLED_CREATE_SECTIONS.has(id) && !id.startsWith('custom:')
    );
    const customTabs = []; // Custom tabs não suportadas na criação ainda
    const selectedSectionWritePolicy = Object.fromEntries(
      selectedOrderedSections.map((id) => [
        id,
        writePolicy === 'admins' || sectionWritePolicy[id] === 'admins' ? 'admins' : 'all',
      ])
    );
    if (selectedOrderedSections.length === 0) {
      setError(t('errors.sectionRequired'));
      return;
    }

    const nodeId = createNode({
      emoji,
      color,
      title,
      description,
      sections: selectedOrderedSections,
      writePolicy,
      customTabs,
      sectionWritePolicy: selectedSectionWritePolicy,
      tags: selectedTags,
    });
    if (!nodeId) {
      setError(t('errors.createFailed'));
      return;
    }
    navigate(`/rodas/${nodeId}`, { replace: true });
  };

  return (
    <div className={s.page}>
      <BackButton label={t('common.backList')} />

      <div className={s.scroll}>
        <h1 className={s.title}>{t('form.newTitle')}</h1>
        <p className={s.sub}>{t('form.newSub')}</p>

        <div className={s.pickerWrap}>
          <div className={s.pickerRow}>
            <div className={s.pickerItem}>
              <button type="button" className={`${s.pickerBtn} ${showEmojiPicker ? s.pickerBtnOpen : ''}`} onClick={() => { setShowEmojiPicker(v => !v); setShowColorPicker(false); }}>
                <span className={s.pickerEmoji}>{emoji}</span>
              </button>
              <span className={s.pickerLabel}>{t('form.icon')}</span>
            </div>
            <div className={s.pickerItem}>
              <button type="button" className={`${s.pickerBtn} ${showColorPicker ? s.pickerBtnOpen : ''}`} onClick={() => { setShowColorPicker(v => !v); setShowEmojiPicker(false); }}>
                <span className={s.pickerSwatch} style={{ background: swatchColor(color) }} />
              </button>
              <span className={s.pickerLabel}>{t('form.color')}</span>
            </div>
          </div>
          {showEmojiPicker && (
            <div className={s.emojiStrip}>
              {EMOJIS.map((e) => (
                <button
                  key={e}
                  className={`${s.emojiBtn} ${emoji === e ? s.emojiBtnOn : ''}`}
                  onClick={() => { setEmoji(e); setShowEmojiPicker(false); }}
                >
                  {e}
                </button>
              ))}
            </div>
          )}
          {showColorPicker && (
            <div className={s.colorStrip}>
              {RODA_PALETTE.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  className={`${s.colorSwatch} ${color === i ? s.colorSwatchOn : ''}`}
                  style={{ background: swatchColor(i) }}
                  onClick={() => { setColor(i); setShowColorPicker(false); }}
                />
              ))}
            </div>
          )}
        </div>

        <div className={s.block}>
          <div className={s.label}>{t('form.title')}</div>
          <input
            className={s.input}
            placeholder={t('form.titlePlaceholder')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className={s.block}>
          <div className={s.label}>{t('form.description')} <span className={s.optional}>{t('form.optional')}</span></div>
          <textarea
            className={s.textarea}
            rows={3}
            placeholder={t('form.descriptionPlaceholder')}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className={s.block}>
          <div className={s.label}>{t('form.topics')}</div>
          <p className={s.hint}>{t('form.topicsHint')}</p>

          <div className={s.tagsEditor} ref={tagsWrapRef}>
            <div className={s.tagsList}>
              {selectedTags.length === 0 && <span className={s.tagsEmpty}>{t('form.noTopicsSelected')}</span>}
              {selectedTags.map((tag) => (
                <span key={tag} className={s.tagChip}>
                  {tag}
                  <button
                    type="button"
                    className={s.tagRemove}
                    onClick={() => removeTag(tag)}
                    aria-label={t('form.removeTopic', { tag })}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            <input
              className={s.input}
              placeholder={t('form.searchOrCreateTopic')}
              value={tagInput}
              onFocus={() => setShowTagSuggestions(true)}
              onChange={(e) => {
                setTagInput(e.target.value);
                setShowTagSuggestions(true);
              }}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                e.preventDefault();
                if (tagSuggestions.length > 0) {
                  addTag(tagSuggestions[0].name);
                  return;
                }
                addTag(tagInput);
              }}
            />

            {showTagSuggestions && tagSuggestions.length > 0 && (
              <div className={s.tagSuggestions}>
                {tagSuggestions.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    className={s.tagSuggestion}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      addTag(tag.name);
                    }}
                  >
                    {tag.name}
                  </button>
                ))}
              </div>
            )}

            {tagInput.trim() && !exactTagMatch && (
              <button
                type="button"
                className={s.tagCreate}
                onClick={() => addTag(tagInput)}
              >
                {t('form.createTopic', { name: tagInput.trim() })}
              </button>
            )}
          </div>
        </div>

        <SectionEditor
          orderedSections={orderedSections}
          onToggle={toggleSection}
          onMove={moveSection}
          writePolicy={writePolicy}
          sectionWritePolicy={sectionWritePolicy}
          onPolicyChange={setSectionPolicy}
          openConfigId={openSectionConfigId}
          onOpenConfigChange={setOpenSectionConfigId}
          disableCustom
          hint={t('form.sectionsHint')}
        />

        <div className={s.block}>
          <div className={s.label}>{t('form.writePolicy.label')}</div>
          <div className={s.policyCards}>
            <button
              type="button"
              className={`${s.policyCard} ${writePolicy === 'all' ? s.policyCardOn : ''}`}
              onClick={() => setWritePolicy('all')}
            >
              <div className={s.policyTitleRow}>
                <Icon name="edit" size={14} color={writePolicy === 'all' ? 'var(--leaf)' : 'var(--ink-muted)'} />
                <span className={s.policyTitle}>{t('form.writePolicy.allTitle')}</span>
              </div>
              <span className={s.policyDesc}>{t('form.writePolicy.allDesc')}</span>
            </button>

            <button
              type="button"
              className={`${s.policyCard} ${writePolicy === 'admins' ? s.policyCardOn : ''}`}
              onClick={() => setWritePolicy('admins')}
            >
              <div className={s.policyTitleRow}>
                <Icon name="star" size={14} color={writePolicy === 'admins' ? 'var(--leaf)' : 'var(--ink-muted)'} />
                <span className={s.policyTitle}>{t('form.writePolicy.adminsTitle')}</span>
              </div>
              <span className={s.policyDesc}>{t('form.writePolicy.adminsDesc')}</span>
            </button>
          </div>
        </div>

        <div className={s.block}>
          <div className={s.label}>{t('form.access.label')}</div>
          <div className={s.disabledCard}>
            <div className={s.disabledRow}>
              <span>{t('form.access.discoveryLabel')}</span>
              <strong>{t('form.access.discoveryValue')}</strong>
            </div>
            <div className={s.disabledRow}>
              <span>{t('form.access.entryLabel')}</span>
              <strong>{t('form.access.entryValue')}</strong>
            </div>
            <div className={s.disabledHint}>
              {t('form.access.hint')}
            </div>
          </div>
        </div>

        {error && <div className={s.error}>{error}</div>}

        <button type="button" className={s.submit} onClick={submit}>
          <Icon name="plus" size={16} color="var(--bg)" />
          {t('form.createAction')}
        </button>
      </div>
    </div>
  );
}
