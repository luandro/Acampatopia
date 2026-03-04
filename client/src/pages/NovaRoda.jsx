import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BackButton from '../components/layout/BackButton.jsx';
import Icon from '../components/ui/Icon.jsx';
import { useRodas } from '../hooks/useRodas.js';
import { normalizeTag } from 'shared/normalize.js';
import s from './NovaRoda.module.css';

const EMOJIS = ['🌱', '💻', '🎵', '📸', '🍳', '🔧', '🎨', '📚', '⚡', '🌍', '🧪', '🤝', '♻️', '🏕️', '💡', '🔍'];
const DEFAULT_SECTIONS = ['conversas', 'registros', 'atividades', 'links'];
const DEFAULT_ACTIVE_SECTIONS = ['conversas', 'registros', 'atividades'];
const DISABLED_CREATE_SECTIONS = new Set(['links']);

const SECTION_OPTIONS = {
  conversas: {
    label: 'Conversas',
    desc: 'Canal aberto para discussão. Posts aparecem em thread.',
    icon: 'chat',
  },
  registros: {
    label: 'Caderno',
    desc: 'Registros públicos conectados à roda ou às atividades relacionadas.',
    icon: 'board',
  },
  links: {
    label: 'Links',
    desc: 'Lista curada de referências e recursos externos.',
    icon: 'link',
  },
  atividades: {
    label: 'Atividades',
    desc: 'Conexões com atividades da agenda e contexto da roda.',
    icon: 'calendar',
  },
};

export default function NovaRoda() {
  const navigate = useNavigate();
  const { createNode, allTags } = useRodas();

  const [emoji, setEmoji] = useState('🌱');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [writePolicy, setWritePolicy] = useState('all');
  const [sectionOrder, setSectionOrder] = useState(DEFAULT_SECTIONS);
  const [sections, setSections] = useState(DEFAULT_ACTIVE_SECTIONS);
  const [sectionWritePolicy, setSectionWritePolicy] = useState(() => (
    Object.fromEntries(DEFAULT_SECTIONS.map((id) => [id, 'all']))
  ));
  const [customSections, setCustomSections] = useState([]);
  const [customSectionName, setCustomSectionName] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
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
            ...base,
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
          desc: 'Seção personalizada (em breve).',
          icon: 'hashtag',
          active: sections.includes(id),
          isCustom: true,
          disabled: true,
        };
      })
      .filter(Boolean);
  }, [sectionOrder, sections, customSections]);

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

  const addCustomSection = () => {
    setError('Seções customizadas estarão disponíveis em breve.');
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
      setError('Digite um nome para a roda.');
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
      setError('Selecione pelo menos uma seção.');
      return;
    }

    const nodeId = createNode({
      emoji,
      title,
      description,
      sections: selectedOrderedSections,
      writePolicy,
      customTabs,
      sectionWritePolicy: selectedSectionWritePolicy,
      tags: selectedTags,
    });
    if (!nodeId) {
      setError('Não foi possível criar a roda agora.');
      return;
    }
    navigate(`/rodas/${nodeId}`);
  };

  return (
    <div className={s.page}>
      <BackButton to="/rodas" label="Rodas" />

      <div className={s.scroll}>
        <h1 className={s.title}>Nova roda</h1>
        <p className={s.sub}>Crie um espaço para organizar conversas, links e conteúdo sobre um tema.</p>

        <div className={s.block}>
          <div className={s.label}>Ícone</div>
          <div className={s.emojiStrip}>
            {EMOJIS.map((e) => (
              <button
                key={e}
                className={`${s.emojiBtn} ${emoji === e ? s.emojiBtnOn : ''}`}
                onClick={() => setEmoji(e)}
              >
                {e}
              </button>
            ))}
          </div>
        </div>

        <div className={s.block}>
          <div className={s.label}>Nome da roda</div>
          <input
            className={s.input}
            placeholder="Ex.: Agroecologia"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className={s.block}>
          <div className={s.label}>Descrição <span className={s.optional}>(opcional)</span></div>
          <textarea
            className={s.textarea}
            rows={3}
            placeholder="Sobre o que é essa roda?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className={s.block}>
          <div className={s.label}>Interesses da roda</div>
          <p className={s.hint}>Escolha tags para facilitar descoberta e organização.</p>

          <div className={s.tagsEditor} ref={tagsWrapRef}>
            <div className={s.tagsList}>
              {selectedTags.length === 0 && <span className={s.tagsEmpty}>Nenhuma tag selecionada.</span>}
              {selectedTags.map((tag) => (
                <span key={tag} className={s.tagChip}>
                  {tag}
                  <button
                    type="button"
                    className={s.tagRemove}
                    onClick={() => removeTag(tag)}
                    aria-label={`Remover tag ${tag}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            <input
              className={s.input}
              placeholder="Buscar ou criar tag"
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
                Criar tag "{tagInput.trim()}"
              </button>
            )}
          </div>
        </div>

        <div className={s.block}>
          <div className={s.label}>Seções da roda</div>
          <p className={s.hint}>Escolha o que essa roda vai ter. A primeira seção vira a aba padrão. Links e seção customizada ficam disponíveis em breve.</p>

          <div className={s.sectionCards}>
            {orderedSections.map((sec, idx) => (
              <div
                key={sec.id}
                className={`${s.sectionCard} ${sec.active ? s.sectionCardOn : ''} ${sec.disabled ? s.sectionCardDisabled : ''}`}
              >
                <div className={s.orderArrows}>
                  <button type="button" className={s.arrowBtn} disabled={sec.disabled || idx === 0} onClick={() => moveSection(sec.id, -1)}>▲</button>
                  <button type="button" className={s.arrowBtn} disabled={sec.disabled || idx === orderedSections.length - 1} onClick={() => moveSection(sec.id, 1)}>▼</button>
                </div>

                <button
                  type="button"
                  className={`${s.checkBtn} ${sec.active ? s.checkBtnOn : ''} ${sec.disabled ? s.checkBtnDisabled : ''}`}
                  onClick={() => toggleSection(sec.id)}
                  disabled={sec.disabled}
                >
                  {sec.active && <Icon name="check" size={12} color="var(--white)" />}
                </button>

                <button
                  type="button"
                  className={`${s.sectionBody} ${sec.disabled ? s.sectionBodyDisabled : ''}`}
                  onClick={() => toggleSection(sec.id)}
                  disabled={sec.disabled}
                >
                  <div className={s.sectionHead}>
                    <Icon
                      name={sec.icon}
                      size={14}
                      color={sec.disabled ? 'var(--ink-light)' : (sec.active ? 'var(--leaf)' : 'var(--ink-muted)')}
                    />
                    <span className={`${s.sectionTitle} ${sec.active ? s.sectionTitleOn : ''} ${sec.disabled ? s.sectionTitleDisabled : ''}`}>{sec.label}</span>
                    {sec.isCustom && <span className={s.customBadge}>custom</span>}
                    {sec.disabled && <span className={s.sectionSoonBadge}>em breve</span>}
                  </div>
                  <span className={s.sectionDesc}>{sec.desc}</span>
                </button>

                {sec.active && !sec.disabled && (
                  <div className={s.sectionPolicyWrap}>
                    <span className={s.sectionPolicyLabel}>Escrita</span>
                    <div className={s.sectionPolicyBtns}>
                      <button
                        type="button"
                        className={`${s.sectionPolicyBtn} ${
                          writePolicy !== 'admins' && sectionWritePolicy[sec.id] !== 'admins' ? s.sectionPolicyBtnOn : ''
                        }`}
                        onClick={() => setSectionPolicy(sec.id, 'all')}
                        disabled={writePolicy === 'admins'}
                      >
                        Todos
                      </button>
                      <button
                        type="button"
                        className={`${s.sectionPolicyBtn} ${
                          writePolicy === 'admins' || sectionWritePolicy[sec.id] === 'admins' ? s.sectionPolicyBtnOn : ''
                        }`}
                        onClick={() => setSectionPolicy(sec.id, 'admins')}
                      >
                        Admins
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className={`${s.customCreator} ${s.customCreatorDisabled}`}>
            <div className={s.customHead}>
              <span className={s.customIcon}>
                <Icon name="hashtag" size={12} color="var(--ink-light)" />
              </span>
              <div className={s.customHeadText}>
                <div className={s.customLabel}>Seção customizada</div>
                <div className={s.customHint}>Ainda não está disponível na criação.</div>
              </div>
              <span className={s.sectionSoonBadge}>em breve</span>
            </div>
            <div className={s.customRow}>
              <input
                className={s.customInput}
                placeholder="Nome da nova seção"
                value={customSectionName}
                onChange={(e) => setCustomSectionName(e.target.value.slice(0, 28))}
                disabled
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomSection();
                  }
                }}
              />
              <button type="button" className={s.customAdd} onClick={addCustomSection} disabled>
                Adicionar
              </button>
            </div>
          </div>
        </div>

        <div className={s.block}>
          <div className={s.label}>Política de escrita</div>
          <div className={s.policyCards}>
            <button
              type="button"
              className={`${s.policyCard} ${writePolicy === 'all' ? s.policyCardOn : ''}`}
              onClick={() => setWritePolicy('all')}
            >
              <div className={s.policyTitleRow}>
                <Icon name="edit" size={14} color={writePolicy === 'all' ? 'var(--leaf)' : 'var(--ink-muted)'} />
                <span className={s.policyTitle}>Todas as pessoas</span>
              </div>
              <span className={s.policyDesc}>Quem participa da roda pode publicar.</span>
            </button>

            <button
              type="button"
              className={`${s.policyCard} ${writePolicy === 'admins' ? s.policyCardOn : ''}`}
              onClick={() => setWritePolicy('admins')}
            >
              <div className={s.policyTitleRow}>
                <Icon name="star" size={14} color={writePolicy === 'admins' ? 'var(--leaf)' : 'var(--ink-muted)'} />
                <span className={s.policyTitle}>Só admins</span>
              </div>
              <span className={s.policyDesc}>Apenas admins podem publicar nesta roda.</span>
            </button>
          </div>
        </div>

        <div className={s.block}>
          <div className={s.label}>Entrada e visibilidade</div>
          <div className={s.disabledCard}>
            <div className={s.disabledRow}>
              <span>Descoberta:</span>
              <strong>listada</strong>
            </div>
            <div className={s.disabledRow}>
              <span>Política de entrada:</span>
              <strong>aberta</strong>
            </div>
            <div className={s.disabledHint}>
              Nesta versão só criamos rodas públicas. Fluxos de convite/privado entram depois.
            </div>
          </div>
        </div>

        {error && <div className={s.error}>{error}</div>}

        <button className={s.submit} onClick={submit}>
          <Icon name="plus" size={16} color="var(--bg)" />
          Criar roda
        </button>
      </div>
    </div>
  );
}
