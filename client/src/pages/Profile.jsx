import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import { useSyncContext } from '../contexts/SyncContext.jsx';
import { useTags } from '../hooks/useTags.js';
import { normalizeTag } from 'shared/normalize.js';
import BackButton from '../components/layout/BackButton.jsx';
import Input from '../components/ui/Input.jsx';
import Button from '../components/ui/Button.jsx';
import { useNavAlwaysHidden } from '../hooks/useShellNav.js';
import { MOTION_MODES, readMotionMode, setMotionMode } from '../config/motion.js';
import { HEADER_SIZES, readHeaderSize, setHeaderSize } from '../config/header.js';
import s from './Profile.module.css';
import ts from './NovaRoda.module.css';

const EMOJI_OPTIONS = [
  '🌱', '🌿', '🌻', '🌾', '🌳', '🍃', '🍀', '🌵',
  '🐦', '🦉', '🦋', '🐝', '🐢', '🐸', '🦎', '🐟',
  '🍅', '🌽', '🍄', '☕', '🍳', '🫖', '🌶️', '🥑',
  '⭐', '🌙', '☀️', '🔥', '💧', '🎶', '🛠️', '💡',
];

const MOTION_OPTIONS = [
  { mode: MOTION_MODES.NORMAL, label: 'Normal' },
  { mode: MOTION_MODES.MORE, label: 'Mais' },
  { mode: MOTION_MODES.OFF, label: 'Sem' },
];

const HEADER_SIZE_OPTIONS = [
  { size: HEADER_SIZES.LARGE, label: 'Grande' },
  { size: HEADER_SIZES.MEDIUM, label: 'Médio' },
  { size: HEADER_SIZES.COMPACT, label: 'Compacto' },
];

export default function Profile({ onDone, edit }) {
  useNavAlwaysHidden();
  const navigate = useNavigate();
  const { person, updateProfile, logout } = useAuth();
  const { doSync } = useSyncContext();
  const { allTags, myTags, addTag, removeTag } = useTags();
  const [name, setName] = useState(person?.name || '');
  const [bio, setBio] = useState(person?.bio || '');
  const [email, setEmail] = useState(person?.contacts?.email || '');
  const [phone, setPhone] = useState(person?.contacts?.phone || '');
  const [links, setLinks] = useState(person?.contacts?.links || []);
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [avatarEmoji, setAvatarEmoji] = useState(person?.avatar_emoji || '🌱');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showActivities, setShowActivities] = useState(person?.privacy_show_activities !== false);
  const [showRecords, setShowRecords] = useState(person?.privacy_show_records !== false);
  const [motionMode, setMotionModeState] = useState(() => readMotionMode());
  const [headerSize, setHeaderSizeState] = useState(() => readHeaderSize());
  const suggestionsRef = useRef(null);
  const inputRef = useRef(null);

  // Fechar dropdown ao clicar fora
  useEffect(() => {
    function handleClickOutside(e) {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const addLink = () => {
    if (!newLinkLabel.trim()) return;
    setLinks([...links, { url: newLinkLabel.trim(), label: newLinkLabel.trim() }]);
    setNewLinkLabel('');
  };

  // Filtrar sugestões: tags que não são minhas + match parcial normalizado
  const myTagIds = new Set(myTags.map(t => t.id));
  const query = normalizeTag(tagInput);
  const suggestions = allTags
    .filter(t => !myTagIds.has(t.id) && (!query || normalizeTag(t.name).includes(query)))
    .slice(0, 8);
  const exactMatch = query && allTags.some(t => normalizeTag(t.name) === query);

  const handleSelectTag = (name) => {
    addTag(name);
    setTagInput('');
    setShowSuggestions(false);
  };

  const handleCreateTag = () => {
    const trimmed = tagInput.trim().toLowerCase();
    if (!trimmed) return;
    addTag(trimmed);
    setTagInput('');
    setShowSuggestions(false);
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (suggestions.length > 0 && exactMatch) {
        handleSelectTag(suggestions[0].name);
      } else if (tagInput.trim()) {
        handleCreateTag();
      }
    }
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    setSaveError('');
    try {
      await updateProfile({
        name: name.trim(),
        bio: bio.trim(),
        contacts: { email: email.trim(), phone: phone.trim(), links },
        avatar_emoji: avatarEmoji,
        privacy_show_activities: showActivities,
        privacy_show_records: showRecords,
      });
      doSync();
      handleDone();
    } catch (err) {
      console.error('Erro ao salvar perfil:', err);
      setSaveError('Não foi possível salvar. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const handleDone = () => {
    if (edit) {
      navigate('/gente');
    } else {
      onDone?.();
    }
  };

  const handleMotionChange = (mode) => {
    const next = setMotionMode(mode);
    setMotionModeState(next);
  };

  const handleHeaderSizeChange = (size) => {
    const next = setHeaderSize(size);
    setHeaderSizeState(next);
  };

  return (
    <>
      {edit && <BackButton label="Gente" />}
      <div className={s.page}>
      <div className={s.header}>
        <h1 className={s.title}>{edit ? 'Editar perfil' : 'Seu perfil'}</h1>
        {!edit && <p className={s.subtitle}>Preencha o que quiser.</p>}
      </div>

      {/* Avatar emoji */}
      <div className={s.emojiSection}>
        <button
          type="button"
          className={s.emojiCurrent}
          onClick={() => setShowEmojiPicker(v => !v)}
        >
          <span className={s.emojiDisplay}>{avatarEmoji}</span>
          <span className={s.emojiChangeLabel}>trocar avatar</span>
        </button>
      </div>

      {showEmojiPicker && (
        <div className={s.emojiGrid}>
          {EMOJI_OPTIONS.map(e => (
            <button
              key={e}
              type="button"
              className={`${s.emojiOption} ${avatarEmoji === e ? s.emojiSelected : ''}`}
              onClick={() => { setAvatarEmoji(e); setShowEmojiPicker(false); }}
            >
              {e}
            </button>
          ))}
        </div>
      )}

      <Input label="Nome *" value={name} onChange={e => setName(e.target.value)} placeholder="Seu nome" />
      <Input label="Bio curta" value={bio} onChange={e => setBio(e.target.value)} placeholder="Ex: planto código e colho feijão" />
      <Input label="Email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Opcional" type="email" />
      <Input label="Telefone / Signal / WhatsApp" value={phone} onChange={e => setPhone(e.target.value)} placeholder="Opcional" type="tel" />

      {/* Links */}
      <div className={s.section}>
        <span className={s.sectionLabel}>Outros links</span>
        <div className={s.linksBox}>
          {links.map((lk, i) => (
            <div key={i} className={s.linkRow}>
              <span className={s.linkIcon}>🔗</span>
              <span className={s.linkText}>{lk.label}</span>
              <button type="button" className={s.linkRemove} onClick={() => setLinks(links.filter((_, idx) => idx !== i))} aria-label="Remover link">✕</button>
            </div>
          ))}
          <div className={s.linkAdd}>
            <input
              className={s.linkInput}
              value={newLinkLabel}
              onChange={e => setNewLinkLabel(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addLink()}
              placeholder="Adicionar link (site, portfólio, etc.)"
            />
            {newLinkLabel.trim() && (
              <button className={s.linkAddBtn} onClick={addLink}>+</button>
            )}
          </div>
        </div>
      </div>

      {/* Interesses */}
      <div className={s.tagsSection}>
        <span className={s.sectionLabel}>Interesses</span>
        <div className={ts.tagsEditor} ref={suggestionsRef}>
          <div className={ts.tagsList}>
            {myTags.length === 0 && <span className={ts.tagsEmpty}>Nenhum interesse ainda.</span>}
            {myTags.map(tag => (
              <span key={tag.id} className={ts.tagChip}>
                {tag.name}
                <button
                  type="button"
                  className={ts.tagRemove}
                  onClick={() => removeTag(tag.id)}
                  aria-label={`Remover ${tag.name}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <input
            ref={inputRef}
            className={ts.input}
            value={tagInput}
            onChange={e => {
              setTagInput(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            onKeyDown={handleTagKeyDown}
            placeholder="Buscar ou criar interesse"
          />

          {showSuggestions && suggestions.length > 0 && (
            <div className={ts.tagSuggestions}>
              {suggestions.map(t => (
                <button
                  key={t.id}
                  type="button"
                  className={ts.tagSuggestion}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelectTag(t.name);
                  }}
                >
                  {t.name}
                </button>
              ))}
            </div>
          )}

          {tagInput.trim() && !exactMatch && (
            <button
              type="button"
              className={ts.tagCreate}
              onClick={handleCreateTag}
            >
              Criar interesse "{tagInput.trim().toLowerCase()}"
            </button>
          )}
        </div>
      </div>

      {/* Privacidade */}
      <div className={s.privacyBox}>
        <span className={s.sectionLabel}>Privacidade</span>
        <label className={s.privacyRow}>
          <input
            type="checkbox"
            className={s.toggle}
            checked={showActivities}
            onChange={e => setShowActivities(e.target.checked)}
          />
          <div>
            <span className={s.privacyLabel}>Mostrar atividades e rodas</span>
            <span className={s.privacyHint}>Outros veem em quais atividades e rodas você participa</span>
          </div>
        </label>
        <label className={`${s.privacyRow} ${s.privacyDisabled}`}>
          <input
            type="checkbox"
            className={s.toggle}
            checked={showRecords}
            disabled
          />
          <div>
            <span className={s.privacyLabel}>Mostrar registros</span>
            <span className={s.privacyHint}>Em breve</span>
          </div>
        </label>
      </div>

      {edit && (
        <div className={s.motionBox}>
          <span className={s.sectionLabel}>Animações</span>
          <div className={s.motionOptions} role="radiogroup" aria-label="Preferência de animações">
            {MOTION_OPTIONS.map((option) => (
              <button
                key={option.mode}
                type="button"
                role="radio"
                aria-checked={motionMode === option.mode}
                className={`${s.motionOption} ${motionMode === option.mode ? s.motionOptionActive : ''}`}
                onClick={() => handleMotionChange(option.mode)}
              >
                {option.label}
              </button>
            ))}
          </div>
          <span className={s.motionHint}>Preferência salva neste aparelho.</span>
        </div>
      )}

      {edit && (
        <div className={s.motionBox}>
          <span className={s.sectionLabel}>Cabeçalho</span>
          <div className={s.motionOptions} role="radiogroup" aria-label="Tamanho padrão de cabeçalho">
            {HEADER_SIZE_OPTIONS.map((option) => (
              <button
                key={option.size}
                type="button"
                role="radio"
                aria-checked={headerSize === option.size}
                className={`${s.motionOption} ${headerSize === option.size ? s.motionOptionActive : ''}`}
                onClick={() => handleHeaderSizeChange(option.size)}
              >
                {option.label}
              </button>
            ))}
          </div>
          <span className={s.motionHint}>Padrão aplicado em todas as telas; no scroll ele recolhe.</span>
        </div>
      )}

      {saveError && <div className={s.saveError}>{saveError}</div>}
      <Button full onClick={handleSave} disabled={!name.trim() || saving}>
        {saving ? 'Salvando...' : edit ? 'Salvar' : 'Continuar'}
      </Button>

      {edit && (
        <button
          type="button"
          className={s.logoutBtn}
          onClick={() => {
            if (window.confirm('Tem certeza que deseja sair?')) logout();
          }}
        >
          Sair da conta
        </button>
      )}
      </div>
    </>
  );
}
