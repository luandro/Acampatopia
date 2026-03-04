import { useState, useRef, useEffect } from 'react';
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
import s from './Gente.module.css';

export default function Gente() {
  const navigate = useNavigate();
  const { person } = useAuth();
  const {
    people, allTags, searchText, setSearchText,
    selectedTags, toggleTag, clearFilters, totalCount,
  } = useGente();
  const { conversations, totalUnread } = useConversas();
  const [subTab, setSubTab] = useState('pessoas');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef(null);
  const wrapRef = useRef(null);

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

  // Filtrar tags sugeridas pelo texto digitado (accent-insensitive)
  const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const filteredTags = allTags.filter(tag =>
    !selectedTags.has(tag.name) &&
    (searchText.length === 0 || normalize(tag.name).includes(normalize(searchText)))
  );

  return (
    <>
      <TopBar title="Gente" sub={`${totalCount} participantes`} />

      <div className={s.tabs}>
        <button
          className={`${s.tab} ${subTab === 'pessoas' ? s.tabActive : ''}`}
          onClick={() => setSubTab('pessoas')}
        >
          Pessoas
        </button>
        <button
          className={`${s.tab} ${subTab === 'conversas' ? s.tabActive : ''}`}
          onClick={() => setSubTab('conversas')}
        >
          Conversas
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
                placeholder={selectedTags.size > 0 ? '' : 'Buscar nome ou interesse...'}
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
                <div className={s.suggestionsLabel}>Filtrar por interesse</div>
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

          <div className={s.list}>
            {selectedTags.size === 0 && !searchText.trim() && (
              <button className={s.myProfile} onClick={() => navigate(`/gente/${person?.id}`)}>
                <Avatar size={44} emoji={person?.avatar_emoji} />
                <div className={s.myProfileInfo}>
                  <span className={s.myProfileName}>{person?.name || 'Sem nome'}</span>
                  <span className={s.myProfileSub}>Meu perfil</span>
                </div>
                <span className={s.myProfilePill}>Ver →</span>
              </button>
            )}
            {people.length === 0 ? (
              <div className={s.empty}>
                <p>Nenhuma pessoa encontrada</p>
              </div>
            ) : (
              people.map(p => <PersonCard key={p.id} person={p} />)
            )}
          </div>
        </>
      )}

      {subTab === 'conversas' && (
        <div className={s.list}>
          {conversations.length === 0 ? (
            <div className={s.empty}>
              <Icon name="chat" size={32} color="var(--ink-light)" />
              <p>Nenhuma conversa ainda</p>
            </div>
          ) : (
            conversations.map(c => <ConversationRow key={c.personId} conversation={c} />)
          )}
        </div>
      )}
    </>
  );
}
