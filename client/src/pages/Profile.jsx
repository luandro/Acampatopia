import { useState } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';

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

  const removeLink = (i) => {
    setLinks(links.filter((_, idx) => idx !== i));
  };

  const addInterest = () => {
    const tag = newInterest.trim().toLowerCase();
    if (!tag || interests.includes(tag)) return;
    setInterests([...interests, tag]);
    setNewInterest('');
  };

  const removeInterest = (tag) => {
    setInterests(interests.filter(t => t !== tag));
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
    <div style={{
      flex: 1, overflowY: 'auto', padding: '0 24px 32px',
      minHeight: '100vh', background: 'var(--bg)',
    }}>
      <div style={{ padding: '16px 0 6px' }}>
        <h1 style={{
          margin: 0, fontFamily: 'var(--font-serif)', fontSize: 24, color: 'var(--soil)',
        }}>Seu perfil</h1>
        <p style={{
          margin: '4px 0 0', fontFamily: 'var(--font-body)', fontSize: 14,
          color: 'var(--ink-muted)',
        }}>Preencha o que quiser.</p>
      </div>

      {/* Foto placeholder */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 18, margin: '24px 0' }}>
        <div style={{
          width: 80, height: 80, borderRadius: '50%', background: 'var(--leaf-bg)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexDirection: 'column', gap: 2,
          border: '2px dashed var(--leaf-soft)',
        }}>
          <span style={{ fontSize: 20 }}>📷</span>
          <span style={{
            fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--leaf)',
          }}>Foto</span>
        </div>
        <span style={{
          fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--ink-muted)',
        }}>Opcional</span>
      </div>

      {/* Campos */}
      <Field label="Nome *" value={name} onChange={setName} placeholder="Seu nome" />
      <Field label="Bio curta" value={bio} onChange={setBio} placeholder="Ex: planto código e colho feijão" />
      <Field label="Email" value={email} onChange={setEmail} placeholder="Opcional" type="email" />
      <Field label="Telefone / Signal / WhatsApp" value={phone} onChange={setPhone} placeholder="Opcional" type="tel" />

      {/* Links */}
      <div style={{ marginBottom: 24 }}>
        <FieldLabel>Outros links</FieldLabel>
        <div style={{
          background: 'var(--white)', borderRadius: 12,
          border: '1.5px solid var(--sand)', overflow: 'hidden',
        }}>
          {links.map((lk, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '11px 16px', borderBottom: '1px solid var(--sand)',
            }}>
              <span style={{ fontSize: 14 }}>🔗</span>
              <span style={{
                fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--leaf)', flex: 1,
              }}>{lk.label}</span>
              <span onClick={() => removeLink(i)} style={{
                cursor: 'pointer', opacity: 0.4, fontSize: 14,
              }}>✕</span>
            </div>
          ))}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px',
          }}>
            <input
              value={newLinkLabel}
              onChange={e => setNewLinkLabel(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addLink()}
              placeholder="Adicionar link (site, portfólio, etc.)"
              style={{
                flex: 1, border: 'none', outline: 'none', padding: '4px 4px',
                fontFamily: 'var(--font-body)', fontSize: 14,
                color: 'var(--ink)', background: 'transparent',
              }}
            />
            {newLinkLabel.trim() && (
              <span onClick={addLink} style={{
                cursor: 'pointer', fontSize: 18, color: 'var(--leaf)',
              }}>+</span>
            )}
          </div>
        </div>
      </div>

      {/* Interesses */}
      <div style={{ marginBottom: 28 }}>
        <FieldLabel>Interesses</FieldLabel>
        <div style={{
          padding: '10px 14px', background: 'var(--white)',
          borderRadius: 12, border: '1.5px solid var(--sand)',
          display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center',
        }}>
          {interests.map(tag => (
            <span key={tag} style={{
              padding: '5px 10px 5px 12px', borderRadius: 16,
              fontFamily: 'var(--font-body)', fontSize: 13,
              background: 'var(--soil)', color: 'var(--bg)',
              display: 'flex', alignItems: 'center', gap: 5,
            }}>
              {tag}
              <span onClick={() => removeInterest(tag)} style={{
                cursor: 'pointer', opacity: 0.6, fontSize: 11,
              }}>✕</span>
            </span>
          ))}
          <input
            value={newInterest}
            onChange={e => setNewInterest(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addInterest()}
            placeholder="adicionar..."
            style={{
              border: 'none', outline: 'none', padding: '4px 0',
              fontFamily: 'var(--font-body)', fontSize: 14,
              color: 'var(--ink)', background: 'transparent',
              minWidth: 80,
            }}
          />
        </div>
      </div>

      {/* Salvar */}
      <button
        onClick={handleSave}
        disabled={!name.trim() || saving}
        style={{
          width: '100%', padding: '15px 0', background: 'var(--soil)',
          color: 'var(--bg)', textAlign: 'center', borderRadius: 14,
          fontFamily: 'var(--font-body)', fontSize: 15, fontWeight: 600,
          cursor: name.trim() ? 'pointer' : 'default',
          opacity: name.trim() ? 1 : 0.4,
          border: 'none', transition: 'opacity 0.2s',
        }}
      >{saving ? 'Salvando...' : 'Continuar'}</button>
    </div>
  );
}

function FieldLabel({ children }) {
  return (
    <label style={{
      fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1.5,
      textTransform: 'uppercase', color: 'var(--ink-muted)',
      display: 'block', marginBottom: 6,
    }}>{children}</label>
  );
}

function Field({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <FieldLabel>{label}</FieldLabel>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          width: '100%', padding: '13px 16px',
          background: 'var(--white)', borderRadius: 12,
          border: '1.5px solid var(--sand)',
          fontFamily: 'var(--font-body)', fontSize: 15,
          color: 'var(--ink)', outline: 'none',
          transition: 'border-color 0.2s',
        }}
        onFocus={e => e.target.style.borderColor = 'var(--soil)'}
        onBlur={e => e.target.style.borderColor = 'var(--sand)'}
      />
    </div>
  );
}
