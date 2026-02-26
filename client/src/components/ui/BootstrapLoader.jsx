import { useEffect, useState } from 'react';
import styles from './BootstrapLoader.module.css';

const FLAVOR_LINES = [
  'A roda de cuidado esta separando cadernos por assunto.',
  'O mutirao de dados esta amarrando pontas entre pessoas e atividades.',
  'A cozinha pediu mais calma: estamos mexendo o banco em fogo baixo.',
  'A radio livre avisou que o mapa chega junto com as conversas.',
  'Tem gente anotando, tem gente respondendo, tem gente mandando audio que virou texto.',
  'As trilhas ja foram abertas; agora estamos ligando os caminhos entre os registros.',
  'O terreiro esta enchendo: trazendo tudo para caber no seu dispositivo.',
  'A fogueira acendeu e as replies comecaram a aparecer.',
  'Organizando o acampamento como quem estende lona antes da chuva.',
];

function phaseExplain(status) {
  const phase = status?.phase || 'idle';
  if (phase === 'bootstrap-fetch') {
    return 'Baixando o pacote inicial do servidor. O tamanho dessa etapa costuma aparecer em MB na rede.';
  }
  if (phase === 'bootstrap-apply-items') {
    return 'Inserindo items no banco local (pessoas, atividades, posts, mensagens).';
  }
  if (phase === 'bootstrap-apply-edges') {
    return 'Inserindo relacoes locais (replies, referencias, chats, interesses).';
  }
  if (phase === 'bootstrap-save') {
    return 'Gravando um snapshot no dispositivo para reabrir mais rapido e manter offline-first.';
  }
  if (phase === 'catchup') {
    return 'Atualizando diferencas desde o ultimo acesso antes de liberar a interface.';
  }
  if (phase === 'done') {
    return 'Tudo pronto. O caderno local ja esta montado.';
  }
  return 'Preparando o banco local e a sincronizacao.';
}

function clampPercent(value) {
  if (!Number.isFinite(value)) return null;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export default function BootstrapLoader({ status }) {
  const [phraseIndex, setPhraseIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setPhraseIndex((n) => (n + 1) % FLAVOR_LINES.length);
    }, 3600);
    return () => clearInterval(id);
  }, []);

  const percent = clampPercent(status?.percent);
  const grow = percent == null ? 0.2 : Math.max(0.12, percent / 100);
  const hasTotal = Number.isFinite(status?.total) && status.total > 0;
  const hasProcessed = Number.isFinite(status?.processed);
  const processedText = hasTotal && hasProcessed
    ? `${status.processed.toLocaleString('pt-BR')} / ${status.total.toLocaleString('pt-BR')}`
    : '—';
  const phaseText = phaseExplain(status);

  return (
    <div className={styles.screen}>
      <div className={styles.panel}>
        <div className={styles.topAccent} />
        <div className={styles.art} style={{ '--grow': grow }}>
          <div className={styles.sun} />
          <div className={styles.sparkles} />
          <div className={styles.soilLine} />
          <div className={styles.sprout}>
            <div className={styles.stem} />
            <div className={styles.leafLeft} />
            <div className={styles.leafRight} />
            <div className={styles.bud} />
          </div>
        </div>

        <div className={styles.copy}>
          <div className={styles.eyebrow}>Acampatopia</div>
          <div className={styles.title}>{status?.label || 'Preparando dados'}</div>
          <div className={styles.detail}>
            {status?.detail || 'Montando o acampamento no seu dispositivo para abrir rapido e seguir funcionando offline.'}
          </div>
        </div>

        <div className={styles.explainBox}>
          <div className={styles.explainText}>{phaseText}</div>
          <div className={styles.explainHint}>
            Esse numero mostra quanta coisa do acampamento ja foi preparada no seu aparelho. Nao e o tamanho do download.
          </div>
        </div>

        <div className={styles.metaRow}>
          <div className={styles.metaChip}>
            <span className={styles.metaLabel}>Registros locais</span>
            <span className={styles.metaValue}>{processedText}</span>
          </div>
          <div className={styles.metaChip}>
            <span className={styles.metaLabel}>Etapa</span>
            <span className={styles.metaValue}>{percent == null ? '...' : `${percent}%`}</span>
          </div>
        </div>

        <div className={styles.track}>
          <div
            className={`${styles.bar} ${percent == null ? styles.barIndeterminate : ''}`}
            style={percent == null ? undefined : { '--progress': percent }}
          />
        </div>

        <div className={styles.flavorInline}>
          <span className={styles.flavorInlineLabel}>Enquanto isso:</span>{' '}
          <span className={styles.flavorInlineText}>{FLAVOR_LINES[phraseIndex]}</span>
        </div>
      </div>
    </div>
  );
}
