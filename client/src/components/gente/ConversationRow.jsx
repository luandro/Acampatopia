import { memo } from 'react';
import { useNavigate } from 'react-router-dom';
import Avatar from '../ui/Avatar.jsx';
import s from './ConversationRow.module.css';

function formatTime(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  const now = new Date();
  const diffMs = now - d;
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return 'agora';
  if (diffMin < 60) return `${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}h`;
  const diffD = Math.floor(diffH / 24);
  return `${diffD}d`;
}

function ConversationRow({ conversation }) {
  const navigate = useNavigate();
  const unread = conversation.unread || 0;

  return (
    <button className={s.row} onClick={() => navigate(`/chat/${conversation.personId}`)}>
      <Avatar size={46} emoji={conversation.avatar_emoji} />
      <div className={s.info}>
        <div className={s.topLine}>
          <span className={s.name}>{conversation.name}</span>
          <span className={s.time}>{formatTime(conversation.lastTime)}</span>
        </div>
        <span className={`${s.lastMsg} ${unread > 0 ? s.lastMsgUnread : ''}`}>{conversation.lastMessage}</span>
      </div>
      <span className={`${s.badge} ${unread > 0 ? '' : s.badgeHidden}`}>{unread || 0}</span>
    </button>
  );
}

function areEqualConversationRowProps(prevProps, nextProps) {
  const prev = prevProps.conversation;
  const next = nextProps.conversation;

  if (prev === next) return true;
  if (!prev || !next) return false;

  if (prev.personId !== next.personId) return false;
  if (prev.name !== next.name) return false;
  if (prev.lastTime !== next.lastTime) return false;
  if (prev.lastMessage !== next.lastMessage) return false;
  if ((prev.unread || 0) !== (next.unread || 0)) return false;
  if (prev.avatar_emoji !== next.avatar_emoji) return false;
  return true;
}

export default memo(ConversationRow, areEqualConversationRowProps);
