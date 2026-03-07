import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import BackButton from '../components/layout/BackButton.jsx';
import Icon from '../components/ui/Icon.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import { useAtividadeForm } from '../hooks/useAtividadeForm.js';
import { normalizeTag } from 'shared/normalize.js';
import { Days, DayLabels, TodayKey } from 'shared/types.js';
import s from './NovaRoda.module.css';

export default function NovaAtividade() {
  const { t } = useTranslation('agenda');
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
      setError(t('errors.titleRequired'));
      return;
    }
    if (!day) {
      setError(t('errors.dayRequired'));
      return;
    }
    if (!timeStart) {
      setError(t('errors.startTimeRequired'));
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
      setError(t('errors.createFailed'));
      return;
    }
    navigate(`/atividade/${actId}`);
  };

  return (
    <div className={s.page}>
      <BackButton label={t('detail.backAgenda')} />

      <div className={s.scroll}>
        <h1 className={s.title}>{t('form.newTitle')}</h1>
        <p className={s.sub}>{t('form.newSub')}</p>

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
          <div className={s.label}>{t('form.day')}</div>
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
          <div className={s.label}>{t('form.time')}</div>
          <div className={s.timeRow}>
            <input
              type="time"
              className={s.timeInput}
              value={timeStart}
              onChange={(e) => setTimeStart(e.target.value)}
              placeholder={t('form.timeStart')}
            />
            <span className={s.timeSep}>→</span>
            <input
              type="time"
              className={s.timeInput}
              value={timeEnd}
              onChange={(e) => setTimeEnd(e.target.value)}
              placeholder={t('form.timeEnd')}
            />
          </div>
        </div>

        {spaces.length > 0 && (() => {
          const aDecidir = spaces.find(sp => sp.name === 'A decidir');
          return (
            <div className={s.block}>
              <div className={s.label}>{t('form.location')} <span className={s.optional}>{t('form.optional')}</span></div>
              <select
                className={s.select}
                value={spaceId}
                onChange={(e) => setSpaceId(e.target.value)}
              >
                <option value="">{t('form.none')}</option>
                {aDecidir && <option value={aDecidir.id}>{aDecidir.name}</option>}
              </select>
              <p className={s.hint}>{t('form.spaceHint')}</p>
            </div>
          );
        })()}

        {/* Facilitação */}
        <div className={s.block}>
          <div className={s.label}>{t('form.facilitation')} <span className={s.optional}>{t('form.optional')}</span></div>
          <p className={s.hint}>{t('form.facilitationHint')}</p>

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
                    aria-label={t('form.removePerson', { name: f.name })}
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
              placeholder={t('form.searchPerson')}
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
          <div className={s.label}>{t('form.topics')} <span className={s.optional}>{t('form.optional')}</span></div>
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
                    aria-label={t('form.removeTopic', { name: tag })}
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
                {t('form.createTopic', { name: tagInput.trim() })}
              </button>
            )}
          </div>
        </div>

        {error && <div className={s.error}>{error}</div>}

        <button className={s.submit} onClick={submit}>
          <Icon name="plus" size={16} color="var(--bg)" />
          {t('form.createAction')}
        </button>
      </div>
    </div>
  );
}
