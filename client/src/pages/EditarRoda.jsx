import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import BackButton from '../components/layout/BackButton.jsx';
import Icon from '../components/ui/Icon.jsx';
import { useRodaBase } from '../hooks/useRodaBase.js';
import { normalizeTag } from 'shared/normalize.js';
import s from './NovaRoda.module.css';

const EMOJIS = ['🌱', '💻', '🎵', '📸', '🍳', '🔧', '🎨', '📚', '⚡', '🌍', '🧪', '🤝', '♻️', '🏕️', '💡', '🔍'];
const DEFAULT_SECTIONS = ['conversas', 'registros', 'atividades', 'links'];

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

function labelFromCustomId(id) {
  return id
    .replace(/^custom:/, '')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || 'Seção customizada';
}

function hydrateFromNode(node) {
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
      if (!customById.has(sec)) customById.set(sec, labelFromCustomId(sec));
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
  const [tagInput, setTagInput] = useState('');
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  const [error, setError] = useState('');
  const [initializedNodeId, setInitializedNodeId] = useState('');
  const tagsWrapRef = useRef(null);

  useEffect(() => {
    if (!node || initializedNodeId === node.id) return;
    const hydrated = hydrateFromNode(node);
    setEmoji(node.emoji || '🌱');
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
  }, [node, initializedNodeId]);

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
        if (base) return { id, ...base, active: sections.includes(id), isCustom: false, disabled: false };
        const custom = customById.get(id);
        if (!custom) return null;
        return {
          id,
          label: custom.label,
          desc: 'Seção personalizada (em breve).',
          icon: 'hashtag',
          active: sections.includes(id),
          isCustom: true,
          disabled: false,
        };
      })
      .filter(Boolean);
  }, [sectionOrder, sections, customSections]);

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
      setError('Digite um nome para a roda.');
      return;
    }

    const selectedOrderedSections = sectionOrder.filter((id) => sections.includes(id));
    if (selectedOrderedSections.length === 0) {
      setError('Selecione pelo menos uma seção.');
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
      title,
      description,
      sections: selectedOrderedSections,
      writePolicy,
      customTabs,
      sectionWritePolicy: selectedSectionWritePolicy,
    });

    if (!result?.ok) {
      if (result?.reason === 'not-admin') setError('Só admins podem editar esta roda.');
      else setError('Não foi possível salvar as alterações agora.');
      return;
    }

    navigate(`/rodas/${nodeId}`);
  };

  const handleAddTag = (name) => {
    const result = addNodeTag(name);
    if (!result?.ok) {
      if (result?.reason === 'forbidden') setError('Só admins podem editar tags desta roda.');
      else setError('Não foi possível adicionar essa tag agora.');
      return;
    }
    setTagInput('');
    setShowTagSuggestions(false);
    setError('');
  };

  const handleRemoveTag = (tagId) => {
    const result = removeNodeTag(tagId);
    if (!result?.ok) {
      if (result?.reason === 'forbidden') setError('Só admins podem editar tags desta roda.');
      else setError('Não foi possível remover essa tag agora.');
      return;
    }
    setError('');
  };

  if (!node) {
    return (
      <div className={s.page}>
        <BackButton to="/rodas" label="Rodas" />
        <div className={s.scroll}>
          <div className={s.error}>Roda não encontrada.</div>
        </div>
      </div>
    );
  }

  if (!canView) {
    return (
      <div className={s.page}>
        <BackButton to="/rodas" label="Rodas" />
        <div className={s.scroll}>
          <div className={s.error}>Essa roda é privada e não está disponível para você.</div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className={s.page}>
        <BackButton to={`/rodas/${nodeId}`} label={node.title || 'Roda'} />
        <div className={s.scroll}>
          <h1 className={s.title}>Editar roda</h1>
          <div className={s.error}>Só admins podem editar a configuração desta roda.</div>
        </div>
      </div>
    );
  }

  return (
    <div className={s.page}>
      <BackButton to={`/rodas/${nodeId}`} label={node.title || 'Roda'} />

      <div className={s.scroll}>
        <h1 className={s.title}>Editar roda</h1>
        <p className={s.sub}>Atualize nome, seções e política de escrita desta roda.</p>

        <div className={s.block}>
          <div className={s.label}>Ícone</div>
          <div className={s.emojiStrip}>
            {EMOJIS.map((e) => (
              <button
                key={e}
                type="button"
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
          <div className={s.label}>Tags da roda</div>
          <p className={s.hint}>Essas tags ajudam na descoberta e na organização por tema.</p>

          <div className={s.tagsEditor} ref={tagsWrapRef}>
            <div className={s.tagsList}>
              {nodeTags.length === 0 && <span className={s.tagsEmpty}>Nenhuma tag ainda.</span>}
              {nodeTags.map((tag) => (
                <span key={tag.id} className={s.tagChip}>
                  {tag.name}
                  <button
                    type="button"
                    className={s.tagRemove}
                    onClick={() => handleRemoveTag(tag.id)}
                    aria-label={`Remover tag ${tag.name}`}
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
                Criar tag "{tagInput.trim()}"
              </button>
            )}
          </div>
        </div>

        <div className={s.block}>
          <div className={s.label}>Seções da roda</div>
          <p className={s.hint}>Escolha o que essa roda vai ter. A primeira seção vira a aba padrão.</p>

          <div className={s.sectionCards}>
            {orderedSections.map((sec, idx) => (
              <div key={sec.id} className={s.sectionRow}>
                <div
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
                    <button
                      type="button"
                      className={`${s.sectionConfigBtn} ${openSectionConfigId === sec.id ? s.sectionConfigBtnOn : ''}`}
                      onClick={() => setOpenSectionConfigId((prev) => (prev === sec.id ? '' : sec.id))}
                    >
                      {openSectionConfigId === sec.id ? 'Fechar' : 'Configurar'}
                    </button>
                  )}
                </div>

                {sec.active && !sec.disabled && openSectionConfigId === sec.id && (
                  <div className={s.sectionConfigPanel}>
                    <div className={s.sectionConfigHead}>
                      <div className={s.sectionConfigTitle}>Configuração da seção</div>
                      <div className={s.sectionConfigHint}>Esse espaço vai receber mais opções em breve.</div>
                    </div>

                    <div className={s.sectionPolicyInline}>
                      <span className={s.sectionPolicyInlineLabel}>Política de escrita</span>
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

                    <div className={s.sectionConfigFuture}>
                      {sec.isCustom
                        ? 'Em breve: nome da seção, campos específicos e regras extras para seções customizadas.'
                        : 'Em breve: opções extras como ajustes de conteúdo e comportamento da seção.'}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {!showCustomCreator && (
            <button
              type="button"
              className={s.customToggleBtn}
              onClick={() => setShowCustomCreator(true)}
            >
              <Icon name="plus" size={13} color="var(--ink-light)" />
              <span className={s.customToggleText}>Adicionar seção customizada</span>
            </button>
          )}

          {showCustomCreator && (
            <div className={s.customCreator}>
              <div className={s.customHead}>
                <span className={s.customIcon}>
                  <Icon name="hashtag" size={12} color="var(--leaf)" />
                </span>
                <div className={s.customHeadText}>
                  <div className={s.customLabel}>Criar seção customizada</div>
                  <div className={s.customHint}>A aba aparece na roda agora. O conteúdo detalhado entra em breve.</div>
                </div>
                <button
                  type="button"
                  className={s.customHideBtn}
                  onClick={() => {
                    setShowCustomCreator(false);
                    setCustomSectionName('');
                  }}
                >
                  Ocultar
                </button>
              </div>
              <div className={s.customRow}>
                <input
                  className={s.customInput}
                  placeholder="Nome da nova seção"
                  value={customSectionName}
                  onChange={(e) => setCustomSectionName(e.target.value.slice(0, 28))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomSection();
                    }
                  }}
                />
                <button type="button" className={s.customAdd} onClick={addCustomSection} disabled={!customSectionName.trim()}>
                  Adicionar
                </button>
              </div>
            </div>
          )}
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
          <Icon name="check" size={16} color="var(--bg)" />
          Salvar alterações
        </button>
      </div>
    </div>
  );
}
