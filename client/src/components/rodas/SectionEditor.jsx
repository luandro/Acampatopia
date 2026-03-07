import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon.jsx';
import s from '../../pages/NovaRoda.module.css';

export const DEFAULT_SECTIONS = ['conversas', 'registros', 'atividades', 'links'];

export const SECTION_OPTIONS = {
  conversas: {
    labelKey: 'sectionOptions.conversas.label',
    descKey: 'sectionOptions.conversas.desc',
    icon: 'chat',
  },
  registros: {
    labelKey: 'sectionOptions.registros.label',
    descKey: 'sectionOptions.registros.desc',
    icon: 'board',
  },
  links: {
    labelKey: 'sectionOptions.links.label',
    descKey: 'sectionOptions.links.desc',
    icon: 'link',
  },
  atividades: {
    labelKey: 'sectionOptions.atividades.label',
    descKey: 'sectionOptions.atividades.desc',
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
  const { t } = useTranslation('rodas');

  return (
    <div className={s.block}>
      <div className={s.label}>{t('sectionEditor.label')}</div>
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
                  {sec.isCustom && <span className={s.customBadge}>{t('sectionEditor.customBadge')}</span>}
                  {sec.disabled && <span className={s.sectionSoonBadge}>{t('sectionEditor.soon')}</span>}
                </div>
                <span className={s.sectionDesc}>{sec.desc}</span>
              </button>

              {sec.active && !sec.disabled && (
                <button
                  type="button"
                  className={`${s.sectionConfigBtn} ${openConfigId === sec.id ? s.sectionConfigBtnOn : ''}`}
                  onClick={() => onOpenConfigChange(openConfigId === sec.id ? '' : sec.id)}
                >
                  {openConfigId === sec.id ? t('sectionEditor.closeConfig') : t('sectionEditor.configure')}
                </button>
              )}
            </div>

            {sec.active && !sec.disabled && openConfigId === sec.id && (
              <div className={s.sectionConfigPanel}>
                <div className={s.sectionConfigHead}>
                  <div className={s.sectionConfigTitle}>{t('sectionEditor.config.title')}</div>
                  <div className={s.sectionConfigHint}>{t('sectionEditor.config.hint')}</div>
                </div>

                <div className={s.sectionPolicyInline}>
                  <span className={s.sectionPolicyInlineLabel}>{t('sectionEditor.policy.label')}</span>
                  <div className={s.sectionPolicyBtns}>
                    <button
                      type="button"
                      className={`${s.sectionPolicyBtn} ${
                        writePolicy !== 'admins' && sectionWritePolicy[sec.id] !== 'admins' ? s.sectionPolicyBtnOn : ''
                      }`}
                      onClick={() => onPolicyChange(sec.id, 'all')}
                      disabled={writePolicy === 'admins'}
                    >
                      {t('sectionEditor.policy.all')}
                    </button>
                    <button
                      type="button"
                      className={`${s.sectionPolicyBtn} ${
                        writePolicy === 'admins' || sectionWritePolicy[sec.id] === 'admins' ? s.sectionPolicyBtnOn : ''
                      }`}
                      onClick={() => onPolicyChange(sec.id, 'admins')}
                    >
                      {t('sectionEditor.policy.admins')}
                    </button>
                  </div>
                </div>

                <div className={s.sectionConfigFuture}>
                  {sec.isCustom
                    ? t('sectionEditor.future.custom')
                    : t('sectionEditor.future.default')}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {disableCustom ? (
        <div className={`${s.customToggleBtn} ${s.customToggleBtnDisabled}`}>
          <Icon name="plus" size={13} color="var(--ink-light)" />
          <span className={s.customToggleText}>{t('sectionEditor.custom.addToggle')}</span>
          <span className={s.sectionSoonBadge}>{t('sectionEditor.soon')}</span>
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
              <span className={s.customToggleText}>{t('sectionEditor.custom.addToggle')}</span>
            </button>
          )}

          {showCustomCreator && (
            <div className={s.customCreator}>
              <div className={s.customHead}>
                <span className={s.customIcon}>
                  <Icon name="hashtag" size={12} color="var(--leaf)" />
                </span>
                <div className={s.customHeadText}>
                  <div className={s.customLabel}>{t('sectionEditor.custom.createTitle')}</div>
                  <div className={s.customHint}>{t('sectionEditor.custom.createHint')}</div>
                </div>
                <button
                  type="button"
                  className={s.customHideBtn}
                  onClick={() => {
                    onCustomCreatorToggle(false);
                    onCustomNameChange('');
                  }}
                >
                  {t('sectionEditor.custom.hide')}
                </button>
              </div>
              <div className={s.customRow}>
                <input
                  className={s.customInput}
                  placeholder={t('sectionEditor.custom.namePlaceholder')}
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
                  {t('sectionEditor.custom.add')}
                </button>
              </div>
            </div>
          )}
        </>
      )}

    </div>
  );
}
