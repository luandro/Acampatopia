import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import BackButton from '../components/layout/BackButton.jsx';
import Icon from '../components/ui/Icon.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import { useAtividadeForm } from '../hooks/useAtividadeForm.js';
import { normalizeTag } from 'shared/normalize.js';
import { Days, DayLabels } from 'shared/types.js';
import s from './NovaRoda.module.css';

export default function EditarAtividade() {
  const { t } = useTranslation('agenda');
  const navigate = useNavigate();
  const { id } = useParams();

  const {
    activity,
    canEdit,
    presenters,
    spaces,
    allPeople,
    allTags,
    activityTags,
    updateActivity,
    addPresenter,
    removePresenter,
    addActivityTag,
    removeActivityTag,
  } = useAtividadeForm(id);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [day, setDay] = useState('');
  const [timeStart, setTimeStart] = useState('');
  const [timeEnd, setTimeEnd] = useState('');
  const [spaceId, setSpaceId] = useState('');
  const [facSearch, setFacSearch] = useState('');
  const [showFacSuggestions, setShowFacSuggestions] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  const [error, setError] = useState('');
  const [initializedId, setInitializedId] = useState('');
  const facWrapRef = useRef(null);
  const tagsWrapRef = useRef(null);

  // Hydrate form from activity data
  useEffect(() => {
    if (!activity || initializedId === activity.id) return;
    setTitle(activity.title || '');
    setDescription(activity.description || '');
    setDay(activity.day || '');
    setTimeStart(activity.time_start || '');
    setTimeEnd(activity.time_end || '');
    setSpaceId(activity.space_id || '');
    setError('');
    setFacSearch('');
    setShowFacSuggestions(false);
    setInitializedId(activity.id);
  }, [activity, initializedId]);

  // Close dropdown on click outside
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
  const activityTagIds = useMemo(() => new Set(activityTags.map((t) => t.id)), [activityTags]);
  const filteredTagSuggestions = useMemo(
    () => allTags
      .filter((tag) => !activityTagIds.has(tag.id) && (!tagQuery || normalizeTag(tag.name).includes(tagQuery)))
      .slice(0, 8),
    [allTags, activityTagIds, tagQuery]
  );
  const exactTagMatch = useMemo(
    () => !!tagQuery && allTags.some((tag) => normalizeTag(tag.name) === tagQuery),
    [allTags, tagQuery]
  );

  const handleAddTag = (name) => {
    addActivityTag(name);
    setTagInput('');
    setShowTagSuggestions(false);
    setError('');
  };

  const presenterIds = useMemo(() => new Set(presenters.map((p) => p.id)), [presenters]);

  const filteredPeople = useMemo(() => {
    const query = facSearch.trim().toLowerCase();
    return allPeople
      .filter((p) => !presenterIds.has(p.id) && (!query || p.name.toLowerCase().includes(query)))
      .slice(0, 6);
  }, [allPeople, presenterIds, facSearch]);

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

    const result = updateActivity({
      title,
      description,
      day,
      time_start: timeStart,
      time_end: timeEnd || null,
      space_id: spaceId || null,
    });

    if (!result?.ok) {
      if (result?.reason === 'forbidden') setError(t('errors.forbiddenEdit'));
      else if (result?.reason === 'not-found') setError(t('errors.notFound'));
      else setError(t('errors.saveFailed'));
      return;
    }

    navigate(`/atividade/${id}`, { replace: true });
  };

  // Loading / not found
  if (!activity) {
    return (
      <div className={s.page}>
        <BackButton label={t('detail.backAgenda')} />
        <div className={s.scroll}>
          <div className={s.error}>{t('errors.notFound')}</div>
        </div>
      </div>
    );
  }

  // Permission guard
  if (!canEdit) {
    return (
      <div className={s.page}>
        <BackButton label={t('detail.backActivity')} />
        <div className={s.scroll}>
          <h1 className={s.title}>{t('form.editTitle')}</h1>
          <div className={s.error}>{t('errors.editForbiddenDetail')}</div>
        </div>
      </div>
    );
  }

  return (
    <div className={s.page}>
      <BackButton label={t('detail.backActivity')} />

      <div className={s.scroll}>
        <h1 className={s.title}>{t('form.editTitle')}</h1>
        <p className={s.sub}>{t('form.editSub')}</p>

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
            />
            <span className={s.timeSep}>→</span>
            <input
              type="time"
              className={s.timeInput}
              value={timeEnd}
              onChange={(e) => setTimeEnd(e.target.value)}
            />
          </div>
        </div>

        {spaces.length > 0 && (
          <div className={s.block}>
            <div className={s.label}>{t('form.location')} <span className={s.optional}>{t('form.optional')}</span></div>
            <select
              className={s.select}
              value={spaceId}
              onChange={(e) => setSpaceId(e.target.value)}
            >
              <option value="">{t('form.none')}</option>
              {spaces.map((sp) => (
                <option key={sp.id} value={sp.id}>{sp.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Facilitação */}
        <div className={s.block}>
          <div className={s.label}>{t('form.facilitation')} <span className={s.optional}>{t('form.optional')}</span></div>

          {presenters.length > 0 && (
            <div className={s.tagsList}>
              {presenters.map((p) => (
                <span key={p.id} className={s.tagChip}>
                  <Avatar emoji={p.avatar_emoji} size={16} />
                  {p.name}
                  <button
                    type="button"
                    className={s.tagRemove}
                    onClick={() => removePresenter(p.id)}
                    aria-label={t('form.removePerson', { name: p.name })}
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
                      addPresenter(p.id);
                      setFacSearch('');
                      setShowFacSuggestions(false);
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
              {activityTags.length === 0 && <span className={s.tagsEmpty}>{t('form.noTopicsYet')}</span>}
              {activityTags.map((tag) => (
                <span key={tag.id} className={s.tagChip}>
                  {tag.name}
                  <button
                    type="button"
                    className={s.tagRemove}
                    onClick={() => removeActivityTag(tag.id)}
                    aria-label={t('form.removeTopic', { name: tag.name })}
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

        {error && <div className={s.error}>{error}</div>}

        <button className={s.submit} onClick={submit}>
          <Icon name="check" size={16} color="var(--bg)" />
          {t('form.saveAction')}
        </button>
      </div>
    </div>
  );
}
