import { Fragment } from 'react';
import s from './FeedSkeleton.module.css';

const WIDTHS = ['92%', '68%', '80%', '55%', '75%'];

function SkeletonDayHeader({ delay = '0ms' }) {
  return (
    <div className={s.dayHeader}>
      <div className={s.dayLabelSk} style={{ animationDelay: delay }} />
      <div className={s.dayLineSk} />
      <div className={s.dayCountSk} style={{ animationDelay: delay }} />
    </div>
  );
}

function SkeletonCard({ index }) {
  const w1 = WIDTHS[index % WIDTHS.length];
  const w2 = WIDTHS[(index + 2) % WIDTHS.length];
  const delay = `${index * 80}ms`;
  return (
    <div className={s.card}>
      <div className={s.top}>
        <div className={s.badge} style={{ animationDelay: delay }} />
        <div className={s.line} style={{ width: '30%', animationDelay: delay }} />
      </div>
      <div className={s.lines}>
        <div className={s.line} style={{ width: w1, animationDelay: delay }} />
        <div className={s.line} style={{ width: w2, animationDelay: delay }} />
      </div>
      <div className={s.footer}>
        <div className={s.avatar} style={{ animationDelay: delay }} />
        <div className={s.line} style={{ width: '25%', animationDelay: delay }} />
      </div>
    </div>
  );
}

export default function FeedSkeleton({ count = 4 }) {
  return (
    <div className={s.wrap}>
      {Array.from({ length: count }, (_, i) => (
        <Fragment key={i}>
          {(i === 0 || i === 3) && <SkeletonDayHeader delay={`${i * 80}ms`} />}
          <SkeletonCard index={i} />
        </Fragment>
      ))}
    </div>
  );
}
