import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BackButton from '../components/layout/BackButton.jsx';
import Icon from '../components/ui/Icon.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import { useAtividadeForm } from '../hooks/useAtividadeForm.js';
import { normalizeTag } from 'shared/normalize.js';
import { Days, DayLabels, TodayKey } from 'shared/types.js';
import s from './NovaRoda.module.css';

export default function NovaAtividade() {
  const navigate = useNavigate();
  const { spaces, allPeople, allTags, createActivity } = useAtividadeForm(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [day, setDay] = useState(TodayKey);
  const [timeStart, setTimeStart] = useState('');
  const [timeEnd, setTimeEnd] = useState('');
  const [spaceId, setSpaceId] = useState('');
  const [facilitators, setFacilitators] = useState([]);
  const [facSearch, setFacSearch] = useState('');
  const [showFacSuggestions, setShowFacSuggestions] = useState(false);
  const [selectedTags, setSelectedTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  const [error, setError] = useState('');
  const facWrapRef = useRef(null);
  const tagsWrapRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    if (!showFacSuggestions) return;
    const handler = (e) => {
      if (facWrapRef.current && !facWrapRef.current.contains(e.target)) {
        setShowFacSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showFacSuggestions]);

  // Close tag dropdown on outside click
  useEffect(() => {
    if (!showTagSuggestions) return;
    const handler = (e) => {
      if (tagsWrapRef.current && !tagsWrapRef.current.contains(e.target)) {
        setShowTagSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showTagSuggestions]);

  const tagQuery = normalizeTag(tagInput);
  const selectedTagNorms = useMemo(() => new Set(selectedTags.map((t) => normalizeTag(t))), [selectedTags]);
  const filteredTagSuggestions = useMemo(
    () => allTags
      .filter((tag) => !selectedTagNorms.has(normalizeTag(tag.name)) && (!tagQuery || normalizeTag(tag.name).includes(tagQuery)))
      .slice(0, 8),
    [allTags, selectedTagNorms, tagQuery]
  );
  const exactTagMatch = useMemo(
    () => !!tagQuery && allTags.some((tag) => normalizeTag(tag.name) === tagQuery),
    [allTags, tagQuery]
  );

  const addTag = (rawName) => {
    const trimmed = (rawName || '').trim();
    if (!trimmed) return;
    const normalized = normalizeTag(trimmed);
    if (!normalized) return;
    setSelectedTags((prev) => {
      if (prev.some((t) => normalizeTag(t) === normalized)) return prev;
      return [...prev, trimmed.toLowerCase()];
    });
    setTagInput('');
    setShowTagSuggestions(false);
    setError('');
  };

  const removeTag = (tagName) => {
    const normalized = normalizeTag(tagName);
    setSelectedTags((prev) => prev.filter((t) => normalizeTag(t) !== normalized));
  };

  const facIds = useMemo(() => new Set(facilitators.map((f) => f.id)), [facilitators]);

  const filteredPeople = useMemo(() => {
    const query = facSearch.trim().toLowerCase();
    return allPeople
      .filter((p) => !facIds.has(p.id) && (!query || p.name.toLowerCase().includes(query)))
      .slice(0, 6);
  }, [allPeople, facIds, facSearch]);

  const addFacilitator = (person) => {
    setFacilitators((prev) => [...prev, person]);
    setFacSearch('');
    setShowFacSuggestions(false);
  };

  const removeFacilitator = (id) => {
    setFacilitators((prev) => prev.filter((f) => f.id !== id));
  };

  const submit = () => {
    setError('');
    if (!title.trim()) {
      setError('Digite um título para a atividade.');
      return;
    }
    if (!day) {
      setError('Selecione um dia.');
      return;
    }
    if (!timeStart) {
      setError('Informe o horário de início.');
      return;
    }

    const actId = createActivity({
      title,
      description,
      day,
      time_start: timeStart,
      time_end: timeEnd || null,
      space_id: spaceId || null,
      facilitatorIds: facilitators.map((f) => f.id),
      tagNames: selectedTags,
    });

    if (!actId) {
      setError('Não foi possível criar a atividade.');
      return;
    }
    navigate(`/atividade/${actId}`);
  };

  return (
    <div className={s.page}>
      <BackButton label="Agenda" />

      <div className={s.scroll}>
        <h1 className={s.title}>Nova atividade</h1>
        <p className={s.sub}>Proponha uma atividade para a programação do encontro.</p>

        <div className={s.block}>
          <div className={s.label}>Título</div>
          <input
            className={s.input}
            placeholder="Ex.: Roda de conversa sobre agroecologia"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className={s.block}>
          <div className={s.label}>Descrição <span className={s.optional}>(opcional)</span></div>
          <textarea
            className={s.textarea}
            rows={3}
            placeholder="O que vai acontecer nessa atividade?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className={s.block}>
          <div className={s.label}>Dia</div>
          <div className={s.dayPills}>
            {Days.map((d) => {
              const label = DayLabels[d];
              return (
                <button
                  key={d}
                  type="button"
                  className={`${s.dayPill} ${day === d ? s.dayPillOn : ''}`}
                  onClick={() => setDay(d)}
                >
                  <span className={s.dayShort}>{label.short}</span>
                  <span className={s.dayNum}>{label.num}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className={s.block}>
          <div className={s.label}>Horário</div>
          <div className={s.timeRow}>
            <input
              type="time"
              className={s.timeInput}
              value={timeStart}
              onChange={(e) => setTimeStart(e.target.value)}
              placeholder="Início"
            />
            <span className={s.timeSep}>→</span>
            <input
              type="time"
              className={s.timeInput}
              value={timeEnd}
              onChange={(e) => setTimeEnd(e.target.value)}
              placeholder="Fim"
            />
          </div>
        </div>

        {spaces.length > 0 && (() => {
          const aDecidir = spaces.find(sp => sp.name === 'A decidir');
          return (
            <div className={s.block}>
              <div className={s.label}>Local <span className={s.optional}>(opcional)</span></div>
              <select
                className={s.select}
                value={spaceId}
                onChange={(e) => setSpaceId(e.target.value)}
              >
                <option value="">Nenhum</option>
                {aDecidir && <option value={aDecidir.id}>{aDecidir.name}</option>}
              </select>
              <p className={s.hint}>A agenda dos espaços é decidida em conjunto toda manhã na reunião geral.</p>
            </div>
          );
        })()}

        {/* Facilitação */}
        <div className={s.block}>
          <div className={s.label}>Facilitação <span className={s.optional}>(opcional)</span></div>
          <p className={s.hint}>Quem vai facilitar ou apresentar essa atividade?</p>

          {facilitators.length > 0 && (
            <div className={s.tagsList}>
              {facilitators.map((f) => (
                <span key={f.id} className={s.tagChip}>
                  <Avatar emoji={f.avatar_emoji} size={16} />
                  {f.name}
                  <button
                    type="button"
                    className={s.tagRemove}
                    onClick={() => removeFacilitator(f.id)}
                    aria-label={`Remover ${f.name}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className={s.facWrap} ref={facWrapRef}>
            {showFacSuggestions && filteredPeople.length > 0 && (
              <div className={s.facSuggestions}>
                {filteredPeople.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={s.facSuggestion}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      addFacilitator(p);
                    }}
                  >
                    <Avatar emoji={p.avatar_emoji} size={22} />
                    <span>{p.name}</span>
                  </button>
                ))}
              </div>
            )}
            <input
              className={s.input}
              placeholder="Buscar pessoa"
              value={facSearch}
              onFocus={() => setShowFacSuggestions(true)}
              onChange={(e) => {
                setFacSearch(e.target.value);
                setShowFacSuggestions(true);
              }}
            />
          </div>
        </div>

        {/* Tópicos */}
        <div className={s.block}>
          <div className={s.label}>Tópicos <span className={s.optional}>(opcional)</span></div>
          <p className={s.hint}>Conecte a atividade a temas para facilitar a descoberta.</p>

          <div className={s.tagsEditor} ref={tagsWrapRef}>
            <div className={s.tagsList}>
              {selectedTags.length === 0 && <span className={s.tagsEmpty}>Nenhum tópico selecionado.</span>}
              {selectedTags.map((tag) => (
                <span key={tag} className={s.tagChip}>
                  {tag}
                  <button
                    type="button"
                    className={s.tagRemove}
                    onClick={() => removeTag(tag)}
                    aria-label={`Remover tópico ${tag}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            <input
              className={s.input}
              placeholder="Buscar ou criar tópico"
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
                  addTag(filteredTagSuggestions[0].name);
                  return;
                }
                addTag(tagInput);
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
                Criar tópico "{tagInput.trim()}"
              </button>
            )}
          </div>
        </div>

        {error && <div className={s.error}>{error}</div>}

        <button className={s.submit} onClick={submit}>
          <Icon name="plus" size={16} color="var(--bg)" />
          Criar atividade
        </button>
      </div>
    </div>
  );
}
