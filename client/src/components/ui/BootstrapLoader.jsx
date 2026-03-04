import { useEffect, useRef, useState } from 'react';
import s from './BootstrapLoader.module.css';

const FLAVOR_LINES = [
  'A cozinha pediu calma — estamos mexendo o banco em fogo baixo.',
  'Esticando a lona antes que chova.',
  'Passando café pro mutirão de dados.',
  'Tem formiga carregando byte no terreiro.',
  'A fogueira acendeu e os registros começaram a esquentar.',
  'Amarrando as pontas entre quem planta e quem programa.',
  'Afinando o berimbau dos metadados.',
  'Quem trouxe o violão? Os edges já estão conectados.',
  'Semeando o banco — cada bit é uma muda.',
  'A roda tá formando, só falta você sentar.',
];

function clampPercent(value) {
  if (!Number.isFinite(value)) return null;
  return Math.max(0, Math.min(100, Math.round(value)));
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
  const [phraseIndex, setPhraseIndex] = useState(() =>
    Math.floor(Math.random() * FLAVOR_LINES.length)
  );
  const [visualGrow, setVisualGrow] = useState(0.05);
  const startTimeRef = useRef(Date.now());
  const rafRef = useRef(null);
  const targetRef = useRef(0.05);
  const shownRef = useRef(new Set([phraseIndex]));

  // Rotate flavor lines — random without repeating until all shown
  useEffect(() => {
    const id = setInterval(() => {
      setPhraseIndex((prev) => {
        if (shownRef.current.size >= FLAVOR_LINES.length) {
          shownRef.current.clear();
        }
        const available = [];
        for (let i = 0; i < FLAVOR_LINES.length; i++) {
          if (i !== prev && !shownRef.current.has(i)) available.push(i);
        }
        if (available.length === 0) return (prev + 1) % FLAVOR_LINES.length;
        const next = available[Math.floor(Math.random() * available.length)];
        shownRef.current.add(next);
        return next;
      });
    }, 3600);
    return () => clearInterval(id);
  }, []);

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

  return (
    <div className={s.screen}>
      {/* ── top: header ── */}
      <div className={s.header}>
        <p className={s.eyebrow}>acampamento</p>
        <h1 className={s.logo}>
          <span className="color-leaf">Lab</span>
          <span className="color-clay">Lab</span>
        </h1>
      </div>

      {/* ── center: plant + progress bar ── */}
      <div className={s.center}>
        <svg
          className={`${s.plant} ${visualGrow > 0.8 ? s.plantSway : ''}`}
          viewBox="0 0 80 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Stem — S-curve from bottom to top */}
          <path
            className={s.plantPath}
            d="M40 95 C40 80, 36 65, 38 50 C40 35, 44 25, 40 10"
            stroke="#7cb87a"
            strokeWidth="3"
            strokeLinecap="round"
            style={{ '--path-len': 90, '--draw': clamp01(visualGrow * 1.5) }}
          />
          {/* Left leaf — branches from ~65% up */}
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
          {/* Right leaf — branches from ~70% up */}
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
          {/* Bud — teardrop at the tip */}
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
            <p className={s.errorTitle}>{authError ? 'Sessão expirada' : 'Não foi possível carregar'}</p>
            <p className={s.errorDetail}>
              {authError
                ? 'Seu acesso expirou ou ficou inválido. Saia e entre novamente para continuar.'
                : (error?.message || 'Ocorreu um erro inesperado ao carregar os dados.')}
            </p>
            <div className={s.errorActions}>
              {authError && typeof onLogout === 'function' && (
                <button className={s.logoutBtn} onClick={onLogout}>Sair e entrar de novo</button>
              )}
              <button className={authError ? s.retryGhostBtn : s.retryBtn} onClick={onRetry}>Tentar de novo</button>
            </div>
          </div>
        ) : (
          <div className={s.progress}>
            <div className={s.phaseLabel}>{status?.label || 'Preparando...'}</div>
            <div className={s.trackWrap}>
              <span className={s.percent}>{percent == null ? '...' : `${percent}%`}</span>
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
                  : `${status.processed.toLocaleString('pt-BR')} / ${status.total.toLocaleString('pt-BR')} registros`
                }
              </span>
            )}
          </div>
        )}
      </div>

      {/* ── bottom: flavor + tagline ── */}
      <div className={s.bottom}>
        {!error && <p className={s.flavor}>"{FLAVOR_LINES[phraseIndex]}"</p>}
        <p className={s.tagline}>tecnologia · agroecologia · comunidade</p>
      </div>
    </div>
  );
}
