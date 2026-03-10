import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import BackButton from '../components/layout/BackButton.jsx';
import SectionEditor, { DEFAULT_SECTIONS, SECTION_OPTIONS } from '../components/rodas/SectionEditor.jsx';
import Icon from '../components/ui/Icon.jsx';
import { useRodaBase } from '../hooks/useRodaBase.js';
import { normalizeTag } from 'shared/normalize.js';
import { RODA_PALETTE, swatchColor } from '../config/rodaColors.js';
import s from './NovaRoda.module.css';

const EMOJIS = ['🌱', '💻', '🎵', '📸', '🍳', '🔧', '🎨', '📚', '⚡', '🌍', '🧪', '🤝', '♻️', '🏕️', '💡', '🔍'];
const DISABLED_SECTIONS = new Set(['links']);

function slugifySectionLabel(value) {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
}

function buildCustomSectionId(label, existingIds) {
  const base = slugifySectionLabel(label) || 'secao';
  let id = `custom:${base}`;
  let index = 2;
  while (existingIds.has(id)) {
    id = `custom:${base}-${index}`;
    index += 1;
  }
  return id;
}

function labelFromCustomId(id, fallbackLabel) {
  return id
    .replace(/^custom:/, '')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || fallbackLabel;
}

function hydrateFromNode(node, fallbackCustomLabel) {
  const seen = new Set();
  const sectionOrder = [];
  const sections = [];
  const customById = new Map((node?.customTabs || []).map((tab) => [tab.id, tab.label]));
  const sectionWritePolicy = {};
  const globalPolicy = node?.writePolicy === 'admins' ? 'admins' : 'all';
  const rawSectionWritePolicy = node?.sectionWritePolicy && typeof node.sectionWritePolicy === 'object'
    ? node.sectionWritePolicy
    : {};

  for (const sec of node?.sections || []) {
    if (typeof sec !== 'string' || seen.has(sec)) continue;
    seen.add(sec);

    if (DEFAULT_SECTIONS.includes(sec)) {
      sectionOrder.push(sec);
      sections.push(sec);
      sectionWritePolicy[sec] = rawSectionWritePolicy[sec] === 'admins' ? 'admins' : globalPolicy;
      continue;
    }

    if (sec.startsWith('custom:')) {
      sectionOrder.push(sec);
      sections.push(sec);
      sectionWritePolicy[sec] = rawSectionWritePolicy[sec] === 'admins' ? 'admins' : globalPolicy;
      if (!customById.has(sec)) customById.set(sec, labelFromCustomId(sec, fallbackCustomLabel));
    }
  }

  for (const sec of DEFAULT_SECTIONS) {
    if (!seen.has(sec)) {
      sectionOrder.push(sec);
      sectionWritePolicy[sec] = rawSectionWritePolicy[sec] === 'admins' ? 'admins' : globalPolicy;
    }
  }

  return {
    sectionOrder: sectionOrder.length > 0 ? sectionOrder : DEFAULT_SECTIONS,
    sections: sections.length > 0 ? sections : ['conversas'],
    customSections: [...customById.entries()].map(([id, label]) => ({ id, label })),
    sectionWritePolicy,
  };
}

export default function EditarRoda() {
  const { t } = useTranslation('rodas');
  const navigate = useNavigate();
  const { nodeId } = useParams();

  const {
    node,
    isMember,
    isAdmin,
    nodeTags,
    availableTags,
    addNodeTag,
    removeNodeTag,
    updateNodeConfig,
  } = useRodaBase(nodeId);

  const canView = !!node && (node.discovery === 'listed' || isMember);

  const [emoji, setEmoji] = useState('🌱');
  const [color, setColor] = useState(0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [writePolicy, setWritePolicy] = useState('all');
  const [sectionOrder, setSectionOrder] = useState(DEFAULT_SECTIONS);
  const [sections, setSections] = useState(DEFAULT_SECTIONS);
  const [sectionWritePolicy, setSectionWritePolicy] = useState(() => (
    Object.fromEntries(DEFAULT_SECTIONS.map((id) => [id, 'all']))
  ));
  const [customSections, setCustomSections] = useState([]);
  const [customSectionName, setCustomSectionName] = useState('');
  const [showCustomCreator, setShowCustomCreator] = useState(false);
  const [openSectionConfigId, setOpenSectionConfigId] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  const [error, setError] = useState('');
  const [initializedNodeId, setInitializedNodeId] = useState('');
  const tagsWrapRef = useRef(null);

  useEffect(() => {
    if (!node || initializedNodeId === node.id) return;
    const hydrated = hydrateFromNode(node, t('detail.customSectionFallback'));
    setEmoji(node.emoji || '🌱');
    setColor(typeof node.color === 'number' ? node.color : 0);
    setTitle(node.title || '');
    setDescription(node.description || '');
    setWritePolicy(node.writePolicy === 'admins' ? 'admins' : 'all');
    setSectionOrder(hydrated.sectionOrder);
    setSections(hydrated.sections);
    setSectionWritePolicy(hydrated.sectionWritePolicy);
    setCustomSections(hydrated.customSections);
    setCustomSectionName('');
    setShowCustomCreator(false);
    setOpenSectionConfigId('');
    setTagInput('');
    setShowTagSuggestions(false);
    setError('');
    setInitializedNodeId(node.id);
  }, [node, initializedNodeId, t]);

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
            disabled: DISABLED_SECTIONS.has(id),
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
          disabled: DISABLED_SECTIONS.has(id),
        };
      })
      .filter(Boolean);
  }, [sectionOrder, sections, customSections, t]);

  const tagQuery = normalizeTag(tagInput);
  const filteredTagSuggestions = useMemo(
    () => availableTags
      .filter((tag) => !tagQuery || normalizeTag(tag.name).includes(tagQuery))
      .slice(0, 8),
    [availableTags, tagQuery]
  );
  const exactTagMatch = useMemo(
    () => !!tagQuery && availableTags.some((tag) => normalizeTag(tag.name) === tagQuery),
    [availableTags, tagQuery]
  );

  useEffect(() => {
    if (!openSectionConfigId) return;
    const stillVisible = orderedSections.some((sec) => sec.id === openSectionConfigId && sec.active && !sec.disabled);
    if (!stillVisible) setOpenSectionConfigId('');
  }, [openSectionConfigId, orderedSections]);

  const toggleSection = (id) => {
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
    setSectionWritePolicy((prev) => ({ ...prev, [id]: policy === 'admins' ? 'admins' : 'all' }));
  };

  const addCustomSection = () => {
    const label = customSectionName.trim();
    if (!label) return;

    const existingIds = new Set(sectionOrder);
    const id = buildCustomSectionId(label, existingIds);
    setCustomSections((prev) => [...prev, { id, label }]);
    setSectionOrder((prev) => [...prev, id]);
    setSections((prev) => [...prev, id]);
    setSectionWritePolicy((prev) => ({ ...prev, [id]: 'all' }));
    setCustomSectionName('');
    setError('');
  };

  const submit = () => {
    setError('');
    if (!title.trim()) {
      setError(t('errors.titleRequired'));
      return;
    }

    const selectedOrderedSections = sectionOrder.filter((id) => sections.includes(id));
    if (selectedOrderedSections.length === 0) {
      setError(t('errors.sectionRequired'));
      return;
    }

    const customTabs = selectedOrderedSections
      .filter((id) => id.startsWith('custom:'))
      .map((id) => customSections.find((sec) => sec.id === id))
      .filter(Boolean)
      .map((sec) => ({ id: sec.id, label: sec.label }));
    const selectedSectionWritePolicy = Object.fromEntries(
      selectedOrderedSections.map((id) => [
        id,
        writePolicy === 'admins' || sectionWritePolicy[id] === 'admins' ? 'admins' : 'all',
      ])
    );

    const result = updateNodeConfig({
      emoji,
      color,
      title,
      description,
      sections: selectedOrderedSections,
      writePolicy,
      customTabs,
      sectionWritePolicy: selectedSectionWritePolicy,
    });

    if (!result?.ok) {
      if (result?.reason === 'not-admin') setError(t('errors.adminOnlyEditNode'));
      else setError(t('errors.saveFailed'));
      return;
    }

    navigate(`/rodas/${nodeId}`, { replace: true });
  };

  const handleAddTag = (name) => {
    const result = addNodeTag(name);
    if (!result?.ok) {
      if (result?.reason === 'forbidden') setError(t('errors.adminOnlyEditTopics'));
      else setError(t('errors.addTopicFailed'));
      return;
    }
    setTagInput('');
    setShowTagSuggestions(false);
    setError('');
  };

  const handleRemoveTag = (tagId) => {
    const result = removeNodeTag(tagId);
    if (!result?.ok) {
      if (result?.reason === 'forbidden') setError(t('errors.adminOnlyEditTopics'));
      else setError(t('errors.removeTopicFailed'));
      return;
    }
    setError('');
  };

  if (!node) {
    return (
      <div className={s.page}>
        <BackButton label={t('common.backList')} />
        <div className={s.scroll}>
          <div className={s.error}>{t('errors.notFound')}</div>
        </div>
      </div>
    );
  }

  if (!canView) {
    return (
      <div className={s.page}>
        <BackButton label={t('common.backList')} />
        <div className={s.scroll}>
          <div className={s.error}>{t('errors.privateUnavailable')}</div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className={s.page}>
        <BackButton label={node.title || t('common.nodeFallback')} />
        <div className={s.scroll}>
          <h1 className={s.title}>{t('form.editTitle')}</h1>
          <div className={s.error}>{t('errors.adminOnlyConfig')}</div>
        </div>
      </div>
    );
  }

  return (
    <div className={s.page}>
      <BackButton label={node.title || t('common.nodeFallback')} />

      <div className={s.scroll}>
        <h1 className={s.title}>{t('form.editTitle')}</h1>
        <p className={s.sub}>{t('form.editSub')}</p>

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
                  type="button"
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
          <p className={s.hint}>{t('form.topicsEditHint')}</p>

          <div className={s.tagsEditor} ref={tagsWrapRef}>
            <div className={s.tagsList}>
              {nodeTags.length === 0 && <span className={s.tagsEmpty}>{t('form.noTopicsYet')}</span>}
              {nodeTags.map((tag) => (
                <span key={tag.id} className={s.tagChip}>
                  {tag.name}
                  <button
                    type="button"
                    className={s.tagRemove}
                    onClick={() => handleRemoveTag(tag.id)}
                    aria-label={t('form.removeTopic', { tag: tag.name })}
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
                if (filteredTagSuggestions.length > 0) {
                  handleAddTag(filteredTagSuggestions[0].name);
                  return;
                }
                if (tagInput.trim()) handleAddTag(tagInput);
              }}
            />

            {showTagSuggestions && filteredTagSuggestions.length > 0 && (
              <div className={s.tagSuggestions}>
                {filteredTagSuggestions.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    className={s.tagSuggestion}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleAddTag(tag.name);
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
                onClick={() => handleAddTag(tagInput)}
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
          showCustomCreator={showCustomCreator}
          onCustomCreatorToggle={setShowCustomCreator}
          customSectionName={customSectionName}
          onCustomNameChange={setCustomSectionName}
          onAddCustom={addCustomSection}
          hint={t('form.sectionsHintEdit')}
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
          <Icon name="check" size={16} color="var(--bg)" />
          {t('form.saveAction')}
        </button>
      </div>
    </div>
  );
}
