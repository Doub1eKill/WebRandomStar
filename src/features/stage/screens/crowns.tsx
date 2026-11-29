/**
 * Award crowns for the winner screen (2026-11-29): one design per award, all in the event's
 * crystal theme (silver body, gold trim, glowing gems). The shape follows the award level and
 * the emblem and gem colour follow the category:
 *
 *   shape    ชนะเลิศ → grand (arches, tall spire)   รองฯ 1 → runner1 (teardrop)   รองฯ 2 → runner2 (low arches)
 *            Top 3 → top3 (circlet, three peaks)   ขวัญใจ → heart   ขวัญใจอดีตนายกฯ → laurel   Popular Vote → popular (sunburst)
 *   category ดาว → star, sapphire gems   เดือน → crescent moon, amethyst gems   ดาวปฏิภาณ → sparkle with orbit, orchid gems
 *
 * crownFor() reads both from the award text, so the operator only picks the award.
 */
import React, { useId } from 'react';

export type CrownShape = 'classic' | 'grand' | 'runner1' | 'runner2' | 'top3' | 'heart' | 'laurel' | 'popular';
export type CrownEmblem = 'gem' | 'star' | 'moon' | 'spark' | 'heart';
export type CrownTone = 'gem' | 'star' | 'moon' | 'spark' | 'heart';

export interface CrownSpec {
  shape: CrownShape;
  emblem: CrownEmblem;
  tone: CrownTone;
}

export const DEFAULT_CROWN: CrownSpec = { shape: 'classic', emblem: 'gem', tone: 'gem' };

/** Pick the crown for an award, e.g. "รางวัลรองชนะเลิศอันดับ 2 · ประเภทเดือน" → runner2 + moon. */
export function crownFor(text: string): CrownSpec {
  const t = text.normalize('NFC').replace(/\s+/g, '').toLowerCase();
  const category: CrownTone | null = t.includes('ดาวปฏิภาณ') ? 'spark' : t.includes('เดือน') ? 'moon' : t.includes('ดาว') ? 'star' : null;
  const tone: CrownTone = category ?? 'gem';

  if (/top3|ท็อป3|ท๊อป3/.test(t)) return { shape: 'top3', emblem: category ?? 'star', tone };
  if (t.includes('popular') || t.includes('ป๊อปปูล่า')) return { shape: 'popular', emblem: 'star', tone };
  if (t.includes('ขวัญใจ')) return { shape: t.includes('อดีต') ? 'laurel' : 'heart', emblem: 'heart', tone: 'heart' };
  const runnerAt = t.indexOf('รอง');
  if (runnerAt >= 0) {
    const place = t.slice(runnerAt).match(/\d/)?.[0];
    return { shape: place && place !== '1' ? 'runner2' : 'runner1', emblem: category ?? 'gem', tone };
  }
  if (/ชนะเลิศ|ผู้ชนะ|winner|ambassador/.test(t)) return { shape: 'grand', emblem: category ?? 'star', tone };
  return { shape: 'classic', emblem: category ?? 'gem', tone };
}

const SHAPE_LABELS: Record<CrownShape, string> = {
  classic: 'มงทั่วไป',
  grand: 'มงชนะเลิศ',
  runner1: 'มงรองชนะเลิศอันดับ 1',
  runner2: 'มงรองชนะเลิศอันดับ 2',
  top3: 'มง Top 3',
  heart: 'มงขวัญใจ',
  laurel: 'มงช่อลอเรล (ขวัญใจ)',
  popular: 'มง Popular Vote'
};

const TONE_LABELS: Record<CrownTone, string> = {
  gem: '',
  star: 'ดาว · ไพลิน',
  moon: 'เดือน · อเมทิสต์',
  spark: 'ดาวปฏิภาณ · ออร์คิด',
  heart: 'ชมพูโรส'
};

/** How the control window names a crown, e.g. "มงชนะเลิศ · เดือน · อเมทิสต์". */
export const crownLabel = (spec: CrownSpec): string => [SHAPE_LABELS[spec.shape], TONE_LABELS[spec.tone]].filter(Boolean).join(' · ');

/** Gem colours per tone: highlight, body, depth. */
const TONES: Record<CrownTone, [string, string, string]> = {
  gem: ['#ffffff', '#a5f3fc', '#6d5bd0'],
  star: ['#ffffff', '#bae6fd', '#2563eb'],
  moon: ['#ffffff', '#ddd6fe', '#7c3aed'],
  spark: ['#ffffff', '#f5d0fe', '#c026d3'],
  heart: ['#ffffff', '#fbcfe8', '#db2777']
};

interface Ids {
  base: string;
  silver: string;
  gold: string;
  gem: string;
  pearl: string;
}

const n = (v: number) => Math.round(v * 100) / 100;

/** A regular star (5 points by default) as a path. */
function starPath(cx: number, cy: number, outer: number, inner: number, points = 5): string {
  const parts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    parts.push(`${i === 0 ? 'M' : 'L'}${n(cx + r * Math.cos(a))} ${n(cy + r * Math.sin(a))}`);
  }
  return parts.join(' ') + ' Z';
}

const sparklePath = (cx: number, cy: number, s: number) => {
  const k = s * 0.26;
  return `M${n(cx)} ${n(cy - s)} L${n(cx + k)} ${n(cy - k)} L${n(cx + s)} ${n(cy)} L${n(cx + k)} ${n(cy + k)} L${n(cx)} ${n(cy + s)} L${n(cx - k)} ${n(cy + k)} L${n(cx - s)} ${n(cy)} L${n(cx - k)} ${n(cy - k)} Z`;
};

const heartPath = (cx: number, cy: number, s: number) =>
  `M${n(cx)} ${n(cy + 0.85 * s)} C${n(cx - 1.25 * s)} ${n(cy + 0.05 * s)} ${n(cx - 0.85 * s)} ${n(cy - 0.95 * s)} ${n(cx)} ${n(cy - 0.4 * s)} ` +
  `C${n(cx + 0.85 * s)} ${n(cy - 0.95 * s)} ${n(cx + 1.25 * s)} ${n(cy + 0.05 * s)} ${n(cx)} ${n(cy + 0.85 * s)} Z`;

/** The category emblem at (cx, cy), about `s` units in radius. */
const Emblem: React.FC<{ kind: CrownEmblem; cx: number; cy: number; s: number; ids: Ids }> = ({ kind, cx, cy, s, ids }) => {
  switch (kind) {
    case 'star':
      return <path d={starPath(cx, cy, s, s * 0.45)} fill={`url(#${ids.gold})`} stroke="#ffffff" strokeOpacity="0.85" strokeWidth="0.6" strokeLinejoin="round" />;
    case 'moon': {
      const mask = `${ids.base}-moon-${Math.round(cx)}-${Math.round(cy)}`;
      return (
        <g>
          <mask id={mask}>
            <rect x={cx - s - 2} y={cy - s - 2} width={2 * s + 4} height={2 * s + 4} fill="white" />
            <circle cx={cx + s * 0.48} cy={cy - s * 0.22} r={s * 0.82} fill="black" />
          </mask>
          <circle cx={cx} cy={cy} r={s} fill={`url(#${ids.pearl})`} mask={`url(#${mask})`} />
          <path d={sparklePath(cx + s * 0.55, cy - s * 0.05, s * 0.32)} fill="#fff7d6" />
        </g>
      );
    }
    case 'spark':
      return (
        <g>
          <ellipse cx={cx} cy={cy} rx={s * 1.35} ry={s * 0.42} fill="none" stroke="#a5f3fc" strokeWidth="0.9" transform={`rotate(-22 ${cx} ${cy})`} />
          <path d={sparklePath(cx, cy, s)} fill={`url(#${ids.gold})`} stroke="#ffffff" strokeOpacity="0.85" strokeWidth="0.5" />
          <circle cx={cx + s * 1.2} cy={cy - s * 0.48} r={s * 0.16} fill="#ffffff" />
        </g>
      );
    case 'heart':
      return (
        <g>
          <path d={heartPath(cx, cy, s)} fill={`url(#${ids.gem})`} stroke="#ffffff" strokeOpacity="0.8" strokeWidth="0.7" />
          <ellipse cx={cx - s * 0.42} cy={cy - s * 0.25} rx={s * 0.2} ry={s * 0.12} fill="#ffffff" opacity="0.8" transform={`rotate(-35 ${cx - s * 0.42} ${cy - s * 0.25})`} />
        </g>
      );
    case 'gem':
      return (
        <g>
          <ellipse cx={cx} cy={cy} rx={s * 0.75} ry={s} fill={`url(#${ids.gem})`} stroke="#ffffff" strokeOpacity="0.6" strokeWidth="0.5" />
          <ellipse cx={cx - s * 0.25} cy={cy - s * 0.4} rx={s * 0.16} ry={s * 0.26} fill="#ffffff" opacity="0.8" />
        </g>
      );
  }
};

const Gem: React.FC<{ cx: number; cy: number; r: number; ids: Ids }> = ({ cx, cy, r, ids }) => <circle cx={cx} cy={cy} r={r} fill={`url(#${ids.gem})`} />;

const Pearls: React.FC<{ xs: number[]; y: number; r?: number }> = ({ xs, y, r = 1.5 }) => (
  <>
    {xs.map((x, i) => <circle key={x} cx={x} cy={y} r={r} fill={i % 2 ? '#a5f3fc' : '#ffffff'} />)}
  </>
);

const outline = { stroke: '#ffffff', strokeOpacity: 0.7, strokeWidth: 1.1, strokeLinejoin: 'round' as const };

function Shape({ spec, ids }: { spec: CrownSpec; ids: Ids }) {
  const silver = `url(#${ids.silver})`;
  const gold = `url(#${ids.gold})`;
  const e = spec.emblem;
  switch (spec.shape) {
    case 'grand':
      return (
        <>
          <path d="M16 60 C18 24 50 12 60 12 C70 12 102 24 104 60" fill="none" stroke={gold} strokeWidth="2.2" />
          <path d="M38 60 C40 34 54 24 60 24 C66 24 80 34 82 60" fill="none" stroke={gold} strokeWidth="1.5" />
          <path d="M8 64 L13 34 L26 48 L34 22 L46 44 L60 18 L74 44 L86 22 L94 48 L107 34 L112 64 Z" fill={silver} {...outline} />
          <rect x="7" y="58" width="106" height="11" rx="3" fill={gold} stroke="#fff6d6" strokeWidth="0.8" />
          {[22, 41, 60, 79, 98].map(x => <ellipse key={x} cx={x} cy={63.5} rx="3.2" ry="2.5" fill={`url(#${ids.gem})`} />)}
          <Gem cx={13} cy={33} r={3.4} ids={ids} />
          <Gem cx={34} cy={21} r={3.4} ids={ids} />
          <Gem cx={86} cy={21} r={3.4} ids={ids} />
          <Gem cx={107} cy={33} r={3.4} ids={ids} />
          <Emblem kind="gem" cx={60} cy={46} s={6.5} ids={ids} />
          <Emblem kind={e} cx={60} cy={10} s={9} ids={ids} />
        </>
      );
    case 'runner1':
      return (
        <>
          <path d="M12 64 L18 40 L32 50 L42 28 L52 46 L60 20 L68 46 L78 28 L88 50 L102 40 L108 64 Z" fill={silver} {...outline} />
          <rect x="11" y="61" width="98" height="7" rx="3" fill={silver} stroke="#ffffff" strokeOpacity="0.6" strokeWidth="0.8" />
          <Pearls xs={[24, 36, 48, 72, 84, 96]} y={64.5} />
          <Gem cx={18} cy={39} r={3} ids={ids} />
          <Gem cx={42} cy={27} r={3} ids={ids} />
          <Gem cx={78} cy={27} r={3} ids={ids} />
          <Gem cx={102} cy={39} r={3} ids={ids} />
          <path d="M60 31 C64 37 66 41 66 44 A6 6 0 0 1 54 44 C54 41 56 37 60 31 Z" fill={`url(#${ids.gem})`} stroke="#ffffff" strokeOpacity="0.7" strokeWidth="0.6" />
          <rect x="57" y="62" width="6" height="5" rx="1" fill={gold} />
          <Emblem kind={e === 'gem' ? 'star' : e} cx={60} cy={12} s={7.5} ids={ids} />
        </>
      );
    case 'runner2':
      return (
        <>
          {/* Pointed tiara with three filigree loops (lower and lacier than runner-up 1). */}
          <path
            d="M14 66 L17 52 Q24 44 32 49 L37 38 Q46 30 54 35 L60 26 L66 35 Q74 30 83 38 L88 49 Q96 44 103 52 L106 66 Z"
            fill={silver}
            {...outline}
          />
          <ellipse cx="36" cy="55" rx="6" ry="4.2" fill="none" stroke="#8b93bd" strokeWidth="1.1" />
          <ellipse cx="60" cy="49" rx="7.5" ry="5.5" fill="none" stroke="#8b93bd" strokeWidth="1.1" />
          <ellipse cx="84" cy="55" rx="6" ry="4.2" fill="none" stroke="#8b93bd" strokeWidth="1.1" />
          <rect x="13" y="62" width="94" height="6" rx="3" fill={silver} stroke="#ffffff" strokeOpacity="0.6" strokeWidth="0.8" />
          <Pearls xs={[22, 46, 74, 98]} y={65} r={1.3} />
          <Gem cx={17} cy={51} r={2.2} ids={ids} />
          <Gem cx={37} cy={37} r={2.6} ids={ids} />
          <Gem cx={83} cy={37} r={2.6} ids={ids} />
          <Gem cx={103} cy={51} r={2.2} ids={ids} />
          <Gem cx={36} cy={55} r={2} ids={ids} />
          <Gem cx={84} cy={55} r={2} ids={ids} />
          <Emblem kind="gem" cx={60} cy={49} s={3.8} ids={ids} />
          <Emblem kind={e === 'gem' ? 'star' : e} cx={60} cy={19} s={6.5} ids={ids} />
        </>
      );
    case 'top3':
      return (
        <>
          <path d="M28 63 L36 42 L44 62 Z" fill={silver} {...outline} />
          <path d="M50 61 L60 32 L70 61 Z" fill={silver} {...outline} />
          <path d="M76 62 L84 42 L92 63 Z" fill={silver} {...outline} />
          <path d="M10 64 Q60 56 110 64 L110 69 Q60 61 10 69 Z" fill={silver} stroke="#ffffff" strokeOpacity="0.7" strokeWidth="0.8" />
          <Pearls xs={[20, 32, 48, 72, 88, 100]} y={63.5} r={1.2} />
          <Emblem kind={e} cx={36} cy={38} s={4.6} ids={ids} />
          <Emblem kind={e} cx={60} cy={25} s={6.8} ids={ids} />
          <Emblem kind={e} cx={84} cy={38} s={4.6} ids={ids} />
        </>
      );
    case 'heart':
      return (
        <>
          <path d="M12 64 L20 42 L34 52 L46 34 L60 46 L74 34 L86 52 L100 42 L108 64 Z" fill={silver} {...outline} />
          <rect x="11" y="61" width="98" height="7" rx="3" fill={silver} stroke="#ffffff" strokeOpacity="0.6" strokeWidth="0.8" />
          <Pearls xs={[24, 38, 52, 68, 82, 96]} y={64.5} />
          <Emblem kind="heart" cx={20} cy={40} s={3.4} ids={ids} />
          <Emblem kind="heart" cx={100} cy={40} s={3.4} ids={ids} />
          <Gem cx={46} cy={33} r={2.8} ids={ids} />
          <Gem cx={74} cy={33} r={2.8} ids={ids} />
          <Emblem kind="heart" cx={60} cy={30} s={11} ids={ids} />
          <path d={sparklePath(60, 11, 4.5)} fill={gold} />
        </>
      );
    case 'laurel': {
      const leaves: [number, number, number][] = [
        [23, 55, -62],
        [26, 47, -55],
        [31, 40, -46],
        [37, 33, -38],
        [44, 27, -28],
        [51, 22, -18]
      ];
      return (
        <>
          <path d="M20 61 Q24 32 54 19" fill="none" stroke={silver} strokeWidth="1.4" />
          <path d="M100 61 Q96 32 66 19" fill="none" stroke={silver} strokeWidth="1.4" />
          {leaves.map(([x, y, a], i) => (
            <React.Fragment key={i}>
              <ellipse cx={x} cy={y} rx="6.2" ry="2.5" fill={i % 2 ? gold : silver} stroke="#ffffff" strokeOpacity="0.6" strokeWidth="0.5" transform={`rotate(${a} ${x} ${y})`} />
              <ellipse cx={120 - x} cy={y} rx="6.2" ry="2.5" fill={i % 2 ? gold : silver} stroke="#ffffff" strokeOpacity="0.6" strokeWidth="0.5" transform={`rotate(${-a} ${120 - x} ${y})`} />
            </React.Fragment>
          ))}
          <rect x="16" y="60" width="88" height="8" rx="3" fill={gold} stroke="#fff6d6" strokeWidth="0.8" />
          <Pearls xs={[28, 42, 56, 64, 78, 92]} y={64} r={1.4} />
          <Emblem kind="heart" cx={60} cy={34} s={9.5} ids={ids} />
          <path d={starPath(60, 13, 5, 2.2)} fill={gold} />
        </>
      );
    }
    case 'popular': {
      const heights = [20, 28, 36, 44, 52, 44, 36, 28, 20];
      return (
        <>
          {heights.map((h, k) => {
            const x = 14 + k * 11.5;
            return <path key={k} d={`M${x - 4.6} 61 L${x} ${61 - h} L${x + 4.6} 61 Z`} fill={silver} {...outline} />;
          })}
          <rect x="9" y="59" width="102" height="9" rx="3" fill={silver} stroke="#ffffff" strokeOpacity="0.6" strokeWidth="0.8" />
          {[20, 40, 60, 80, 100].map(x => <Gem key={x} cx={x} cy={63.5} r={2.3} ids={ids} />)}
          {heights.map((h, k) => {
            const x = 14 + k * 11.5;
            return k === 4 ? null : <path key={k} d={starPath(x, 61 - h - 1, 3.2, 1.4)} fill={gold} />;
          })}
          <Emblem kind="star" cx={60} cy={8} s={7} ids={ids} />
        </>
      );
    }
    case 'classic':
    default:
      return (
        <>
          <path d="M8 62 L14 36 L30 50 L42 24 L52 44 L60 16 L68 44 L78 24 L90 50 L106 36 L112 62 Z" fill={silver} {...outline} />
          <rect x="8" y="60" width="104" height="8" rx="3" fill={silver} stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1" />
          <Gem cx={14} cy={35} r={3.2} ids={ids} />
          <Gem cx={42} cy={23} r={3.6} ids={ids} />
          <Gem cx={78} cy={23} r={3.6} ids={ids} />
          <Gem cx={106} cy={35} r={3.2} ids={ids} />
          <Emblem kind={e} cx={60} cy={51} s={7} ids={ids} />
          <path d={sparklePath(60, 17, 9)} fill={gold} />
          <Pearls xs={[30, 45, 75, 90]} y={64} r={1.6} />
        </>
      );
  }
}

/** An award crown (viewBox 120 × 72; the band sits at the bottom). */
export const Crown: React.FC<{ spec?: CrownSpec; className?: string }> = ({ spec = DEFAULT_CROWN, className }) => {
  // Unique ids per crown: several are on screen at once.
  const base = useId().replace(/:/g, '');
  const ids: Ids = { base, silver: `${base}-silver`, gold: `${base}-gold`, gem: `${base}-gem`, pearl: `${base}-pearl` };
  const [hi, mid, deep] = TONES[spec.tone];
  return (
    <svg className={className} viewBox="0 0 120 72" aria-hidden="true" focusable="false" data-crown={spec.shape} data-tone={spec.tone}>
      <defs>
        <linearGradient id={ids.silver} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="#dfe4f5" />
          <stop offset="0.55" stopColor="#9aa3c7" />
          <stop offset="1" stopColor="#f2f4ff" />
        </linearGradient>
        <linearGradient id={ids.gold} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset="0.55" stopColor="#f5d98a" />
          <stop offset="1" stopColor="#c9953a" />
        </linearGradient>
        <radialGradient id={ids.gem} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor={hi} />
          <stop offset="0.5" stopColor={mid} />
          <stop offset="1" stopColor={deep} />
        </radialGradient>
        <radialGradient id={ids.pearl} cx="0.35" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#e0e7ff" />
          <stop offset="1" stopColor="#a5b4fc" />
        </radialGradient>
      </defs>
      <Shape spec={spec} ids={ids} />
    </svg>
  );
};
