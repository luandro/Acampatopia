import { useState } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import Input from '../components/ui/Input.jsx';
import Button from '../components/ui/Button.jsx';
import Tag from '../components/ui/Tag.jsx';
import s from './Profile.module.css';

export default function Profile({ onDone }) {
  const { person, updateProfile } = useAuth();
  const [name, setName] = useState(person?.name || '');
  const [bio, setBio] = useState(person?.bio || '');
  const [email, setEmail] = useState(person?.contacts?.email || '');
  const [phone, setPhone] = useState(person?.contacts?.phone || '');
  const [links, setLinks] = useState(person?.contacts?.links || []);
  const [interests, setInterests] = useState(person?.interests || []);
  const [newInterest, setNewInterest] = useState('');
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [saving, setSaving] = useState(false);

  const addLink = () => {
    if (!newLinkLabel.trim()) return;
    setLinks([...links, { url: newLinkLabel.trim(), label: newLinkLabel.trim() }]);
    setNewLinkLabel('');
  };

  const addInterest = () => {
    const tag = newInterest.trim().toLowerCase();
    if (!tag || interests.includes(tag)) return;
    setInterests([...interests, tag]);
    setNewInterest('');
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        bio: bio.trim(),
        contacts: { email: email.trim(), phone: phone.trim(), links },
        interests,
      });
      onDone?.();
    } catch (err) {
      console.error('Erro ao salvar perfil:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={s.page}>
      <div className={s.header}>
        <h1 className={s.title}>Seu perfil</h1>
        <p className={s.subtitle}>Preencha o que quiser.</p>
      </div>

      <div className={s.photoSection}>
        <div className={s.photoPlaceholder}>
          <span style={{ fontSize: 20 }}>📷</span>
          <span className={s.photoLabel}>Foto</span>
        </div>
        <span className="color-ink-muted text-sm">Opcional</span>
      </div>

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
              <span style={{ fontSize: 14 }}>🔗</span>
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
      <div className={s.section}>
        <span className={s.sectionLabel}>Interesses</span>
        <div className={s.tagsBox}>
          {interests.map(tag => (
            <Tag key={tag} onRemove={() => setInterests(interests.filter(t => t !== tag))}>
              {tag}
            </Tag>
          ))}
          <input
            className={s.tagInput}
            value={newInterest}
            onChange={e => setNewInterest(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addInterest()}
            placeholder="adicionar..."
          />
        </div>
      </div>

      <Button full onClick={handleSave} disabled={!name.trim() || saving}>
        {saving ? 'Salvando...' : 'Continuar'}
      </Button>
    </div>
  );
}
