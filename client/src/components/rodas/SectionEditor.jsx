import Icon from '../ui/Icon.jsx';
import s from '../../pages/NovaRoda.module.css';

export const DEFAULT_SECTIONS = ['conversas', 'registros', 'atividades', 'links'];

export const SECTION_OPTIONS = {
  conversas: {
    label: 'Conversas',
    desc: 'Canal aberto para discussão. Posts aparecem em thread.',
    icon: 'chat',
  },
  registros: {
    label: 'Caderno',
    desc: 'Registros públicos conectados à roda ou às atividades relacionadas.',
    icon: 'board',
  },
  links: {
    label: 'Links',
    desc: 'Lista curada de referências e recursos externos.',
    icon: 'link',
  },
  atividades: {
    label: 'Atividades',
    desc: 'Conexões com atividades da agenda e contexto da roda.',
    icon: 'calendar',
  },
};

export default function SectionEditor({
  orderedSections,
  onToggle,
  onMove,
  writePolicy,
  sectionWritePolicy,
  onPolicyChange,
  openConfigId,
  onOpenConfigChange,
  showCustomCreator,
  onCustomCreatorToggle,
  customSectionName,
  onCustomNameChange,
  onAddCustom,
  disableCustom,
  hint,
}) {
  return (
    <div className={s.block}>
      <div className={s.label}>Seções da roda</div>
      {hint && <p className={s.hint}>{hint}</p>}

      <div className={s.sectionCards}>
        {orderedSections.map((sec, idx) => (
          <div key={sec.id} className={s.sectionRow}>
            <div
              className={`${s.sectionCard} ${sec.active ? s.sectionCardOn : ''} ${sec.disabled ? s.sectionCardDisabled : ''}`}
            >
              <div className={s.orderArrows}>
                <button type="button" className={s.arrowBtn} disabled={sec.disabled || idx === 0} onClick={() => onMove(sec.id, -1)}>▲</button>
                <button type="button" className={s.arrowBtn} disabled={sec.disabled || idx === orderedSections.length - 1} onClick={() => onMove(sec.id, 1)}>▼</button>
              </div>

              <button
                type="button"
                className={`${s.checkBtn} ${sec.active ? s.checkBtnOn : ''} ${sec.disabled ? s.checkBtnDisabled : ''}`}
                onClick={() => onToggle(sec.id)}
                disabled={sec.disabled}
              >
                {sec.active && <Icon name="check" size={12} color="var(--white)" />}
              </button>

              <button
                type="button"
                className={`${s.sectionBody} ${sec.disabled ? s.sectionBodyDisabled : ''}`}
                onClick={() => onToggle(sec.id)}
                disabled={sec.disabled}
              >
                <div className={s.sectionHead}>
                  <Icon
                    name={sec.icon}
                    size={14}
                    color={sec.disabled ? 'var(--ink-light)' : (sec.active ? 'var(--leaf)' : 'var(--ink-muted)')}
                  />
                  <span className={`${s.sectionTitle} ${sec.active ? s.sectionTitleOn : ''} ${sec.disabled ? s.sectionTitleDisabled : ''}`}>{sec.label}</span>
                  {sec.isCustom && <span className={s.customBadge}>custom</span>}
                  {sec.disabled && <span className={s.sectionSoonBadge}>em breve</span>}
                </div>
                <span className={s.sectionDesc}>{sec.desc}</span>
              </button>

              {sec.active && !sec.disabled && (
                <button
                  type="button"
                  className={`${s.sectionConfigBtn} ${openConfigId === sec.id ? s.sectionConfigBtnOn : ''}`}
                  onClick={() => onOpenConfigChange(openConfigId === sec.id ? '' : sec.id)}
                >
                  {openConfigId === sec.id ? 'Fechar' : 'Configurar'}
                </button>
              )}
            </div>

            {sec.active && !sec.disabled && openConfigId === sec.id && (
              <div className={s.sectionConfigPanel}>
                <div className={s.sectionConfigHead}>
                  <div className={s.sectionConfigTitle}>Configuração da seção</div>
                  <div className={s.sectionConfigHint}>Esse espaço vai receber mais opções em breve.</div>
                </div>

                <div className={s.sectionPolicyInline}>
                  <span className={s.sectionPolicyInlineLabel}>Política de escrita</span>
                  <div className={s.sectionPolicyBtns}>
                    <button
                      type="button"
                      className={`${s.sectionPolicyBtn} ${
                        writePolicy !== 'admins' && sectionWritePolicy[sec.id] !== 'admins' ? s.sectionPolicyBtnOn : ''
                      }`}
                      onClick={() => onPolicyChange(sec.id, 'all')}
                      disabled={writePolicy === 'admins'}
                    >
                      Todos
                    </button>
                    <button
                      type="button"
                      className={`${s.sectionPolicyBtn} ${
                        writePolicy === 'admins' || sectionWritePolicy[sec.id] === 'admins' ? s.sectionPolicyBtnOn : ''
                      }`}
                      onClick={() => onPolicyChange(sec.id, 'admins')}
                    >
                      Admins
                    </button>
                  </div>
                </div>

                <div className={s.sectionConfigFuture}>
                  {sec.isCustom
                    ? 'Em breve: nome da seção, campos específicos e regras extras para seções customizadas.'
                    : 'Em breve: opções extras como ajustes de conteúdo e comportamento da seção.'}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {disableCustom ? (
        <div className={`${s.customToggleBtn} ${s.customToggleBtnDisabled}`}>
          <Icon name="plus" size={13} color="var(--ink-light)" />
          <span className={s.customToggleText}>Adicionar seção customizada</span>
          <span className={s.sectionSoonBadge}>em breve</span>
        </div>
      ) : (
        <>
          {!showCustomCreator && (
            <button
              type="button"
              className={s.customToggleBtn}
              onClick={() => onCustomCreatorToggle(true)}
            >
              <Icon name="plus" size={13} color="var(--ink-light)" />
              <span className={s.customToggleText}>Adicionar seção customizada</span>
            </button>
          )}

          {showCustomCreator && (
            <div className={s.customCreator}>
              <div className={s.customHead}>
                <span className={s.customIcon}>
                  <Icon name="hashtag" size={12} color="var(--leaf)" />
                </span>
                <div className={s.customHeadText}>
                  <div className={s.customLabel}>Criar seção customizada</div>
                  <div className={s.customHint}>A aba aparece na roda agora. O conteúdo detalhado entra em breve.</div>
                </div>
                <button
                  type="button"
                  className={s.customHideBtn}
                  onClick={() => {
                    onCustomCreatorToggle(false);
                    onCustomNameChange('');
                  }}
                >
                  Ocultar
                </button>
              </div>
              <div className={s.customRow}>
                <input
                  className={s.customInput}
                  placeholder="Nome da nova seção"
                  value={customSectionName}
                  onChange={(e) => onCustomNameChange(e.target.value.slice(0, 28))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      onAddCustom();
                    }
                  }}
                />
                <button type="button" className={s.customAdd} onClick={onAddCustom} disabled={!customSectionName.trim()}>
                  Adicionar
                </button>
              </div>
            </div>
          )}
        </>
      )}

    </div>
  );
}
