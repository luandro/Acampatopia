import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useNavigate } from 'react-router-dom';
import Avatar from '../components/ui/Avatar.jsx';
import Icon from '../components/ui/Icon.jsx';
import { canNavigateBack } from '../components/layout/BackButton.jsx';
import { useChat } from '../hooks/useChat.js';
import { useNavAlwaysHidden } from '../hooks/useShellNav.js';
import s from './Chat.module.css';

function formatTime(isoStr, locale) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  return d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

const EMOJIS = [
  '😄','😂','🥰','👍','👏','🙏','🔥','✨',
  '🌱','🌿','🌻','🌎','💧','☀️','🌙','⭐',
  '🍅','🌽','🍳','☕','🎶','🛠️','💡','❤️',
];

export default function Chat() {
  const { t, i18n } = useTranslation('people');
  useNavAlwaysHidden();
  const { personId } = useParams();
  const navigate = useNavigate();
  const { messages, sendMessage, otherPerson, hasOlder, loadOlder } = useChat(personId);
  const [text, setText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const emojiRef = useRef(null);
  const preserveScrollRef = useRef(null);

  useLayoutEffect(() => {
    const node = listRef.current;
    if (!node) return;

    const preserve = preserveScrollRef.current;
    if (preserve) {
      const nextHeight = node.scrollHeight;
      node.scrollTop = nextHeight - preserve.height + preserve.top;
      preserveScrollRef.current = null;
      return;
    }

    node.scrollTop = node.scrollHeight;
  }, [messages.length]);

  // Fechar emoji picker ao clicar fora
  useEffect(() => {
    if (!showEmoji) return;
    function handleClick(e) {
      if (emojiRef.current && !emojiRef.current.contains(e.target)) {
        setShowEmoji(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showEmoji]);

  const insertEmoji = (emoji) => {
    setText(prev => prev + emoji);
    setShowEmoji(false);
    inputRef.current?.focus();
  };

  const handleSend = () => {
    if (!text.trim()) return;
    sendMessage(text);
    setText('');
    inputRef.current?.focus();
  };

  const handleBack = () => {
    if (canNavigateBack()) {
      navigate(-1);
      return;
    }
    navigate('/gente');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };
  const locale = i18n.resolvedLanguage?.toLowerCase().startsWith('en') ? 'en-US' : 'pt-BR';

  const handleLoadOlder = () => {
    const node = listRef.current;
    if (node) {
      preserveScrollRef.current = { height: node.scrollHeight, top: node.scrollTop };
    }
    loadOlder();
  };

  // Pessoa não encontrada — sem composer
  if (!otherPerson) {
    return (
      <div className={s.page}>
        <div className={s.header}>
          <button type="button" className={s.backBtn} onClick={handleBack} aria-label={t('chat.backAria')}>
            <Icon name="back" size={20} color="var(--ink-muted)" />
          </button>
          <span className={s.headerName}>{t('chat.notFound')}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={s.page}>
      <div className={s.header}>
        <button type="button" className={s.backBtn} onClick={handleBack} aria-label={t('chat.backAria')}>
          <Icon name="back" size={20} color="var(--ink-muted)" />
        </button>
        <Avatar size={34} emoji={otherPerson.avatar_emoji} />
        <span className={s.headerName}>{otherPerson.name}</span>
      </div>

      <div className={s.messages} ref={listRef}>
        {hasOlder && (
          <div className={s.loadOlderWrap}>
            <button type="button" className={s.loadOlderBtn} onClick={handleLoadOlder}>
              Carregar mensagens anteriores
            </button>
          </div>
        )}
        {messages.length === 0 && (
          <div className={s.empty}>
            <p>{t('chat.empty')}</p>
          </div>
        )}
        {messages.map(msg => (
          <div key={msg.id} className={msg.isMine ? s.wrapMine : s.wrapTheirs}>
            <div className={`${s.bubble} ${msg.isMine ? s.mine : s.theirs}`}>
              {msg.text}
            </div>
            <div className={`${s.time} ${msg.isMine ? s.timeRight : ''}`}>
              {formatTime(msg.createdAt, locale)}
            </div>
          </div>
        ))}
      </div>

      <div className={s.inputArea} ref={emojiRef}>
        {showEmoji && (
          <div className={s.emojiPicker}>
            {EMOJIS.map(e => (
              <button key={e} type="button" className={s.emojiBtn} onClick={() => insertEmoji(e)}>
                {e}
              </button>
            ))}
          </div>
        )}
        <div className={s.inputBar}>
          <button
            type="button"
            className={`${s.emojiToggle} ${showEmoji ? s.emojiToggleOpen : ''}`}
            onClick={() => setShowEmoji(v => !v)}
            aria-label={t('chat.emojisAria')}
          >
            {showEmoji
              ? <Icon name="x" size={18} color="var(--ink-muted)" />
              : <span className={s.emojiToggleIcon}>😊</span>
            }
          </button>
          <input
            ref={inputRef}
            className={s.input}
            type="text"
            placeholder={t('chat.messagePlaceholder')}
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button
            className={s.sendBtn}
            onClick={handleSend}
            disabled={!text.trim()}
          >
            <Icon name="send" size={18} color="var(--bg)" />
          </button>
        </div>
      </div>
    </div>
  );
}
