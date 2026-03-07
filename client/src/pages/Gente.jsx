import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import TopBar from '../components/layout/TopBar.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Icon from '../components/ui/Icon.jsx';
import Tag from '../components/ui/Tag.jsx';
import PersonCard from '../components/gente/PersonCard.jsx';
import ConversationRow from '../components/gente/ConversationRow.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { useGente } from '../hooks/useGente.js';
import { useConversas } from '../hooks/useConversas.js';
import { useScrollBehavior } from '../hooks/useScrollBehavior.js';
import { useNavHiddenOnScroll } from '../hooks/useShellNav.js';
import { SCROLL_HIDE_PRESETS } from '../config/scroll.js';
import s from './Gente.module.css';

let lastSubTab = 'pessoas';

export default function Gente() {
  const { t } = useTranslation('people');
  const navigate = useNavigate();
  const { person } = useAuth();
  const {
    people, allTags, searchText, setSearchText,
    selectedTags, toggleTag, clearFilters, totalCount,
  } = useGente();
  const { conversations, totalUnread } = useConversas();
  const [subTab, setSubTab] = useState(lastSubTab);
  const [tabWobbleKey, setTabWobbleKey] = useState(0);
  const [tabSlider, setTabSlider] = useState({ left: 0, width: 0, ready: false });
  const [showSuggestions, setShowSuggestions] = useState(false);
  const tabsRef = useRef(null);
  const wobbleTimerRef = useRef(null);
  const inputRef = useRef(null);
  const wrapRef = useRef(null);
  const { collapsed, onScroll, expand } = useScrollBehavior(SCROLL_HIDE_PRESETS.gente);
  useNavHiddenOnScroll(collapsed);

  // Fechar sugestões ao clicar fora
  useEffect(() => {
    function handleClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    const rail = tabsRef.current;
    if (!rail) return;
    const active = rail.querySelector(`[data-subtab="${subTab}"]`);
    if (!active) return;
    setTabSlider({ left: active.offsetLeft, width: active.offsetWidth, ready: true });
  }, [subTab, totalUnread]);

  useEffect(() => {
    expand();
  }, [subTab, expand]);

  useEffect(() => {
    const handleResize = () => {
      const rail = tabsRef.current;
      if (!rail) return;
      const active = rail.querySelector(`[data-subtab="${subTab}"]`);
      if (!active) return;
      setTabSlider({ left: active.offsetLeft, width: active.offsetWidth, ready: true });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [subTab, totalUnread]);

  useEffect(() => () => {
    if (wobbleTimerRef.current) window.clearTimeout(wobbleTimerRef.current);
  }, []);

  // Filtrar tags sugeridas pelo texto digitado (accent-insensitive)
  const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const filteredTags = allTags.filter(tag =>
    !selectedTags.has(tag.name) &&
    (searchText.length === 0 || normalize(tag.name).includes(normalize(searchText)))
  );

  const triggerPostSlideWobble = () => {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--motion-duration-lens-slide').trim();
    let delayMs = 140;
    if (raw.endsWith('ms')) delayMs = Number.parseFloat(raw);
    else if (raw.endsWith('s')) delayMs = Number.parseFloat(raw) * 1000;
    if (wobbleTimerRef.current) window.clearTimeout(wobbleTimerRef.current);
    wobbleTimerRef.current = window.setTimeout(() => {
      setTabWobbleKey(k => k + 1);
    }, Math.max(30, Number.isFinite(delayMs) ? delayMs + 12 : 152));
  };

  const handleSubTabChange = (nextTab) => {
    if (nextTab === subTab) return;
    lastSubTab = nextTab;
    setSubTab(nextTab);
    triggerPostSlideWobble();
  };

  return (
    <>
      <TopBar title={t('list.topBar.title')} sub={t('list.topBar.sub', { count: totalCount })} collapsed={collapsed} />

      <div className={s.tabs} ref={tabsRef}>
        {tabSlider.ready && (
          <div
            className={s.tabSlider}
            style={{ left: tabSlider.left, width: tabSlider.width }}
          >
            <span
              key={`gente-tab-wobble-${tabWobbleKey}`}
              className={`${s.tabSliderPlate} ${tabWobbleKey > 0 ? s.tabSliderWobble : ''}`}
            />
          </div>
        )}
        <button
          data-subtab="pessoas"
          className={`${s.tab} ${subTab === 'pessoas' ? s.tabActive : ''}`}
          onClick={() => handleSubTabChange('pessoas')}
        >
          {t('list.tabs.people')}
        </button>
        <button
          data-subtab="conversas"
          className={`${s.tab} ${subTab === 'conversas' ? s.tabActive : ''}`}
          onClick={() => handleSubTabChange('conversas')}
        >
          {t('list.tabs.conversations')}
          <span className={`${s.tabBadge} ${totalUnread > 0 ? '' : s.tabBadgeHidden}`}>{totalUnread || 0}</span>
        </button>
      </div>

      {subTab === 'pessoas' && (
        <>
          <div className={s.searchWrap} ref={wrapRef}>
            <div className={s.searchBox} onClick={() => inputRef.current?.focus()}>
              <Icon name="search" size={18} color="var(--ink-light)" />
              {selectedTags.size > 0 ? (
                [...selectedTags].map(tag => (
                  <span key={tag} className={s.filterTag}>
                    {tag}
                    <span className={s.filterTagRemove} onClick={(e) => { e.stopPropagation(); toggleTag(tag); }}>
                      <Icon name="x" size={12} color="var(--ink-light)" />
                    </span>
                  </span>
                ))
              ) : null}
              <input
                ref={inputRef}
                className={s.searchInput}
                type="text"
                placeholder={selectedTags.size > 0 ? '' : t('list.searchPlaceholder')}
                value={searchText}
                onChange={e => {
                  setSearchText(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
              />
            </div>

            {showSuggestions && filteredTags.length > 0 && (
              <div className={s.suggestions}>
                <div className={s.suggestionsLabel}>{t('list.suggestionsLabel')}</div>
                {filteredTags.slice(0, 6).map(tag => (
                  <button
                    key={tag.id}
                    className={s.suggestion}
                    onClick={() => {
                      toggleTag(tag.name);
                      setSearchText('');
                      setShowSuggestions(false);
                    }}
                  >
                    {tag.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className={s.list} onScroll={onScroll}>
            {selectedTags.size === 0 && !searchText.trim() && (
              <button className={s.myProfile} onClick={() => navigate(`/gente/${person?.id}`)}>
                <Avatar size={44} emoji={person?.avatar_emoji} />
                <div className={s.myProfileInfo}>
                  <span className={s.myProfileName}>{person?.name || t('common.unnamed')}</span>
                  <span className={s.myProfileSub}>{t('list.myProfile')}</span>
                </div>
                <span className={s.myProfilePill}>{t('list.viewAction')}</span>
              </button>
            )}
            {people.length === 0 ? (
              <div className={s.empty}>
                <p>{t('list.emptyPeople')}</p>
              </div>
            ) : (
              people.map(p => <PersonCard key={p.id} person={p} />)
            )}
          </div>
        </>
      )}

      {subTab === 'conversas' && (
        <div className={s.list} onScroll={onScroll}>
          {conversations.length === 0 ? (
            <div className={s.empty}>
              <Icon name="chat" size={32} color="var(--ink-light)" />
              <p>{t('list.emptyConversations')}</p>
            </div>
          ) : (
            conversations.map(c => <ConversationRow key={c.personId} conversation={c} />)
          )}
        </div>
      )}
    </>
  );
}
