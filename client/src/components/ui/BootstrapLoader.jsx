import { useEffect, useRef, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import s from './BootstrapLoader.module.css';

const WELCOME_CARD_IDS = ['welcome', 'agenda', 'people', 'records', 'groups', 'topics'];

const CARD_INTERVAL_MS = 4500;
const FADE_MS = 350;

function clampPercent(value) {
  if (!Number.isFinite(value)) return null;
  // Cap at 99 to avoid flash before unmount
  return Math.max(0, Math.min(99, Math.round(value)));
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));

// Minimum 2s of visible growth regardless of load speed
const MIN_GROW_DURATION_MS = 2000;

function isAuthLikeError(error) {
  if (!error) return false;
  if (error.status === 401) return true;
  const msg = String(error?.message || '').toLowerCase();
  return msg.includes('401') || msg.includes('auth') || msg.includes('token') || msg.includes('sessao') || msg.includes('sessão');
}

export default function BootstrapLoader({ status, error, onRetry, onLogout }) {
  const { t, i18n } = useTranslation('sync');
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFading, setCardFading] = useState(false);
  const [visualGrow, setVisualGrow] = useState(0.05);
  const startTimeRef = useRef(Date.now());
  const rafRef = useRef(null);
  const targetRef = useRef(0.05);
  const locale = i18n.resolvedLanguage || i18n.language || 'pt-BR';
  const welcomeCards = WELCOME_CARD_IDS.map((id) => ({
    title: t(`cards.${id}.title`),
    body: t(`cards.${id}.body`),
  }));

  // Rotate welcome cards with fade transition
  const advanceCard = useCallback(() => {
    setCardFading(true);
    setTimeout(() => {
      setCardIndex((prev) => (prev + 1) % welcomeCards.length);
      setCardFading(false);
    }, FADE_MS);
  }, [welcomeCards.length]);

  useEffect(() => {
    const id = setInterval(advanceCard, CARD_INTERVAL_MS);
    return () => clearInterval(id);
  }, [advanceCard]);

  const percent = clampPercent(status?.percent);
  const hasTotal = Number.isFinite(status?.total) && status.total > 0 && Number.isFinite(status?.processed);
  const isDownloading = status?.phase === 'bootstrap-fetch';
  const authError = isAuthLikeError(error);

  // Animate growth smoothly toward target, respecting min duration
  useEffect(() => {
    const rawTarget = percent == null ? 0.12 : Math.max(0.12, percent / 100);
    targetRef.current = rawTarget;

    const tick = () => {
      const elapsed = Date.now() - startTimeRef.current;
      const timeFraction = Math.min(1, elapsed / MIN_GROW_DURATION_MS);

      // Ease-out curve for organic feel
      const eased = 1 - Math.pow(1 - timeFraction, 2.5);

      // At minimum, grow proportionally to time elapsed,
      // but never exceed the actual target
      const timeBasedMin = 0.05 + eased * 0.95;
      const current = Math.min(targetRef.current, timeBasedMin);

      setVisualGrow(current);

      if (current < targetRef.current || timeFraction < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [percent]);

  const card = welcomeCards[cardIndex];

  return (
    <div className={s.screen}>
      {/* -- top: header -- */}
      <div className={s.header}>
        <p className={s.eyebrow}>{t('eyebrow')}</p>
        <h1 className={s.logo}>
          <span className="color-leaf">Lab</span>
          <span className="color-clay">Lab</span>
        </h1>
      </div>

      {/* -- middle: welcome cards -- */}
      <div className={s.cardArea}>
        <div className={`${s.card} ${cardFading ? s.cardFading : ''}`}>
          <p className={s.cardTitle}>{card.title}</p>
          <p className={s.cardBody}>{card.body}</p>
        </div>
        <div className={s.dots}>
          {welcomeCards.map((_, i) => (
            <span
              key={i}
              className={`${s.dot} ${i === cardIndex ? s.dotActive : ''}`}
            />
          ))}
        </div>
      </div>

      {/* -- bottom: plant + progress + tagline -- */}
      <div className={s.bottom}>
        <svg
          className={`${s.plant} ${visualGrow > 0.8 ? s.plantSway : ''}`}
          viewBox="0 0 80 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Stem */}
          <path
            className={s.plantPath}
            d="M40 95 C40 80, 36 65, 38 50 C40 35, 44 25, 40 10"
            stroke="#7cb87a"
            strokeWidth="3"
            strokeLinecap="round"
            style={{ '--path-len': 90, '--draw': clamp01(visualGrow * 1.5) }}
          />
          {/* Left leaf */}
          <path
            className={s.plantPath}
            d="M38 42 C30 38, 18 36, 14 42 C10 48, 22 50, 36 46"
            stroke="#8ec990"
            strokeWidth="2"
            strokeLinecap="round"
            fill="rgba(194,230,184,0.35)"
            fillOpacity={clamp01((visualGrow - 0.3) * 2.5)}
            style={{ '--path-len': 62, '--draw': clamp01((visualGrow - 0.3) * 2.5) }}
          />
          {/* Right leaf */}
          <path
            className={s.plantPath}
            d="M42 36 C50 32, 62 30, 66 36 C70 42, 58 44, 44 40"
            stroke="#8ec990"
            strokeWidth="2"
            strokeLinecap="round"
            fill="rgba(194,230,184,0.35)"
            fillOpacity={clamp01((visualGrow - 0.35) * 2.5)}
            style={{ '--path-len': 62, '--draw': clamp01((visualGrow - 0.35) * 2.5) }}
          />
          {/* Bud */}
          <path
            className={s.plantPath}
            d="M40 10 C36 6, 34 2, 40 0 C46 2, 44 6, 40 10Z"
            stroke="#a8d4a0"
            strokeWidth="2"
            strokeLinejoin="round"
            fill="rgba(223,240,216,0.4)"
            fillOpacity={clamp01((visualGrow - 0.5) * 3)}
            style={{ '--path-len': 28, '--draw': clamp01((visualGrow - 0.5) * 3) }}
          />
        </svg>

        {error ? (
          <div className={s.errorBlock}>
            <p className={s.errorTitle}>{authError ? t('errorBlock.sessionExpired') : t('errorBlock.cannotLoad')}</p>
            <p className={s.errorDetail}>
              {authError
                ? t('errorBlock.sessionExpiredDetail')
                : (error?.message || t('errorBlock.unexpectedDetail'))}
            </p>
            <div className={s.errorActions}>
              {authError && typeof onLogout === 'function' && (
                <button className={s.logoutBtn} onClick={onLogout}>{t('actions.logoutAgain')}</button>
              )}
              <button className={authError ? s.retryGhostBtn : s.retryBtn} onClick={onRetry}>{t('actions.retry')}</button>
            </div>
          </div>
        ) : (
          <div className={s.progress}>
            <div className={s.phaseLabel}>{status?.label || t('loader.preparingEllipsis')}</div>
            <div className={s.trackWrap}>
              <div className={s.track}>
                <div
                  className={`${s.bar} ${percent == null ? s.barIndeterminate : ''}`}
                  style={percent == null ? undefined : { '--progress': percent }}
                />
              </div>
            </div>
            {hasTotal && (
              <span className={s.counter}>
                {isDownloading
                  ? `${(status.processed / 1024).toFixed(0)} / ${(status.total / 1024).toFixed(0)} KB`
                  : t('counter.records', {
                    processed: status.processed.toLocaleString(locale),
                    total: status.total.toLocaleString(locale),
                  })
                }
                {!isDownloading && status.totalBytes > 0 && (
                  <span className={s.counterMb}>{` · ${(status.totalBytes / (1024 * 1024)).toFixed(1)} MB`}</span>
                )}
              </span>
            )}
          </div>
        )}

        <p className={s.tagline}>{t('tagline')}</p>
        <p className={s.boilerplate}>{t('boilerplate')}</p>
      </div>
    </div>
  );
}
