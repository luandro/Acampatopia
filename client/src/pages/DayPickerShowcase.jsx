import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Days, DayLabels, TodayKey } from 'shared/types.js';

const MOCK_SELECTED = Days[4];

/* Helper: weekday labels embaixo */
function WeekdayRow({ sel }) {
  return (
    <div style={{ display: 'flex', marginTop: 4 }}>
      {Days.map(day => {
        const label = DayLabels[day];
        const active = day === sel;
        const today = day === TodayKey;
        return (
          <span key={day} style={{
            flex: 1, textAlign: 'center',
            fontFamily: 'var(--font-mono)', fontSize: 8, letterSpacing: 0.5,
            textTransform: 'uppercase',
            color: active || today ? 'var(--soil-mid)' : 'var(--ink-light)',
            fontWeight: today ? 600 : 400,
          }}>{label.short}</span>
        );
      })}
    </div>
  );
}

/* ── 1: Ativo leaf-bg (verde pastel) ── */
function Variant1() {
  const [sel, setSel] = useState(MOCK_SELECTED);
  return (
    <div style={{ margin: '0 20px' }}>
      <div style={{
        display: 'flex', background: 'var(--sand)', borderRadius: 10, padding: 3,
      }}>
        {Days.map(day => {
          const label = DayLabels[day];
          const active = day === sel;
          const today = day === TodayKey;
          return (
            <button key={day} onClick={() => setSel(day)} style={{
              flex: 1, padding: '7px 0', border: 'none',
              background: active ? 'var(--leaf-bg)' : 'transparent',
              borderRadius: 8, cursor: 'pointer', position: 'relative',
              boxShadow: active ? '0 1px 3px rgba(74,124,89,0.1)' : 'none',
              transition: 'all 0.15s',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{
                fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1,
                fontWeight: active || today ? 700 : 500,
                color: active ? 'var(--leaf)' : today ? 'var(--soil)' : 'var(--ink-muted)',
              }}>{label.num}</span>
              {today && (
                <span style={{
                  width: 14, height: 2, borderRadius: 1,
                  background: 'var(--leaf)', position: 'absolute', bottom: 3,
                }} />
              )}
            </button>
          );
        })}
      </div>
      <WeekdayRow sel={sel} />
    </div>
  );
}

/* ── 2: Ativo clay-light (terracota pastel) ── */
function Variant2() {
  const [sel, setSel] = useState(MOCK_SELECTED);
  return (
    <div style={{ margin: '0 20px' }}>
      <div style={{
        display: 'flex', background: 'var(--sand)', borderRadius: 10, padding: 3,
      }}>
        {Days.map(day => {
          const label = DayLabels[day];
          const active = day === sel;
          const today = day === TodayKey;
          return (
            <button key={day} onClick={() => setSel(day)} style={{
              flex: 1, padding: '7px 0', border: 'none',
              background: active ? 'var(--clay-light)' : 'transparent',
              borderRadius: 8, cursor: 'pointer', position: 'relative',
              boxShadow: active ? '0 1px 3px rgba(198,125,74,0.1)' : 'none',
              transition: 'all 0.15s',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{
                fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1,
                fontWeight: active || today ? 700 : 500,
                color: active ? 'var(--clay)' : today ? 'var(--soil)' : 'var(--ink-muted)',
              }}>{label.num}</span>
              {today && (
                <span style={{
                  width: 14, height: 2, borderRadius: 1,
                  background: 'var(--leaf)', position: 'absolute', bottom: 3,
                }} />
              )}
            </button>
          );
        })}
      </div>
      <WeekdayRow sel={sel} />
    </div>
  );
}

/* ── 3: Ativo gold-bg (dourado pastel) ── */
function Variant3() {
  const [sel, setSel] = useState(MOCK_SELECTED);
  return (
    <div style={{ margin: '0 20px' }}>
      <div style={{
        display: 'flex', background: 'var(--sand)', borderRadius: 10, padding: 3,
      }}>
        {Days.map(day => {
          const label = DayLabels[day];
          const active = day === sel;
          const today = day === TodayKey;
          return (
            <button key={day} onClick={() => setSel(day)} style={{
              flex: 1, padding: '7px 0', border: 'none',
              background: active ? 'var(--gold-bg)' : 'transparent',
              borderRadius: 8, cursor: 'pointer', position: 'relative',
              boxShadow: active ? '0 1px 3px rgba(200,155,42,0.1)' : 'none',
              transition: 'all 0.15s',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{
                fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1,
                fontWeight: active || today ? 700 : 500,
                color: active ? 'var(--gold)' : today ? 'var(--soil)' : 'var(--ink-muted)',
              }}>{label.num}</span>
              {today && (
                <span style={{
                  width: 14, height: 2, borderRadius: 1,
                  background: 'var(--leaf)', position: 'absolute', bottom: 3,
                }} />
              )}
            </button>
          );
        })}
      </div>
      <WeekdayRow sel={sel} />
    </div>
  );
}

/* ── 4: Ativo white com borda leaf sutil ── */
function Variant4() {
  const [sel, setSel] = useState(MOCK_SELECTED);
  return (
    <div style={{ margin: '0 20px' }}>
      <div style={{
        display: 'flex', background: 'var(--sand)', borderRadius: 10, padding: 3,
      }}>
        {Days.map(day => {
          const label = DayLabels[day];
          const active = day === sel;
          const today = day === TodayKey;
          return (
            <button key={day} onClick={() => setSel(day)} style={{
              flex: 1, padding: '6px 0', border: active ? '1.5px solid var(--leaf-soft)' : '1.5px solid transparent',
              background: active ? 'var(--white)' : 'transparent',
              borderRadius: 8, cursor: 'pointer', position: 'relative',
              transition: 'all 0.15s',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{
                fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1,
                fontWeight: active || today ? 700 : 500,
                color: active ? 'var(--leaf)' : today ? 'var(--soil)' : 'var(--ink-muted)',
              }}>{label.num}</span>
              {today && (
                <span style={{
                  width: 14, height: 2, borderRadius: 1,
                  background: 'var(--leaf)', position: 'absolute', bottom: 2,
                }} />
              )}
            </button>
          );
        })}
      </div>
      <WeekdayRow sel={sel} />
    </div>
  );
}

/* ── 5: Ativo leaf-bg + borda leaf ── */
function Variant5() {
  const [sel, setSel] = useState(MOCK_SELECTED);
  return (
    <div style={{ margin: '0 20px' }}>
      <div style={{
        display: 'flex', background: 'var(--sand)', borderRadius: 10, padding: 3,
      }}>
        {Days.map(day => {
          const label = DayLabels[day];
          const active = day === sel;
          const today = day === TodayKey;
          return (
            <button key={day} onClick={() => setSel(day)} style={{
              flex: 1, padding: '6px 0', border: active ? '1.5px solid var(--leaf-soft)' : '1.5px solid transparent',
              background: active ? 'var(--leaf-bg)' : 'transparent',
              borderRadius: 8, cursor: 'pointer', position: 'relative',
              transition: 'all 0.15s',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{
                fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1,
                fontWeight: active || today ? 700 : 500,
                color: active ? 'var(--leaf)' : today ? 'var(--soil)' : 'var(--ink-muted)',
              }}>{label.num}</span>
              {today && (
                <span style={{
                  width: 14, height: 2, borderRadius: 1,
                  background: 'var(--leaf)', position: 'absolute', bottom: 2,
                }} />
              )}
            </button>
          );
        })}
      </div>
      <WeekdayRow sel={sel} />
    </div>
  );
}

/* ── 6: Ativo clay-light + borda clay sutil ── */
function Variant6() {
  const [sel, setSel] = useState(MOCK_SELECTED);
  return (
    <div style={{ margin: '0 20px' }}>
      <div style={{
        display: 'flex', background: 'var(--sand)', borderRadius: 10, padding: 3,
      }}>
        {Days.map(day => {
          const label = DayLabels[day];
          const active = day === sel;
          const today = day === TodayKey;
          return (
            <button key={day} onClick={() => setSel(day)} style={{
              flex: 1, padding: '6px 0', border: active ? '1.5px solid var(--clay)' : '1.5px solid transparent',
              background: active ? 'var(--clay-light)' : 'transparent',
              borderRadius: 8, cursor: 'pointer', position: 'relative',
              transition: 'all 0.15s',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{
                fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1,
                fontWeight: active || today ? 700 : 500,
                color: active ? 'var(--clay)' : today ? 'var(--soil)' : 'var(--ink-muted)',
              }}>{label.num}</span>
              {today && (
                <span style={{
                  width: 14, height: 2, borderRadius: 1,
                  background: 'var(--leaf)', position: 'absolute', bottom: 2,
                }} />
              )}
            </button>
          );
        })}
      </div>
      <WeekdayRow sel={sel} />
    </div>
  );
}

/* ── Showcase ── */
export default function DayPickerShowcase() {
  const { t } = useTranslation('showcase');
  const section = { marginBottom: 24 };
  const lbl = {
    fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1.5,
    textTransform: 'uppercase', color: 'var(--ink-muted)',
    padding: '0 24px 6px', display: 'block',
  };

  return (
    <div style={{ padding: '24px 0 40px', flex: 1, overflowY: 'auto' }}>
      <h1 style={{
        fontFamily: 'var(--font-serif)', fontSize: 22, fontWeight: 700,
        color: 'var(--soil)', padding: '0 24px 20px',
      }}>{t('dayPicker.title')}</h1>

      <div style={section}>
        <span style={lbl}>{t('dayPicker.variant1')}</span>
        <Variant1 />
      </div>
      <div style={section}>
        <span style={lbl}>{t('dayPicker.variant2')}</span>
        <Variant2 />
      </div>
      <div style={section}>
        <span style={lbl}>{t('dayPicker.variant3')}</span>
        <Variant3 />
      </div>
      <div style={section}>
        <span style={lbl}>{t('dayPicker.variant4')}</span>
        <Variant4 />
      </div>
      <div style={section}>
        <span style={lbl}>{t('dayPicker.variant5')}</span>
        <Variant5 />
      </div>
      <div style={section}>
        <span style={lbl}>{t('dayPicker.variant6')}</span>
        <Variant6 />
      </div>
    </div>
  );
}
