// Mockup (Dec 4, step 4 of the Pug + Terrier and Driftwood work): the new card backs. Driftwood shore, one scene for
// every deck (each deck's friend on a driftwood log on a pebble beach at dusk; the cats seen from behind, as on every
// Cats back), and the Pug + Terrier deck's own back for each of the other palettes. Coordinates are on the 140×196
// reference card; `detailed` is false at play size (under 80px wide). Written to move into src/cards/ once approved.
import { useId } from 'react';
import { ASPECT, CreatureAt, VIEWBOX } from '../../src/art/Creature';
import { FoxOwlAt } from '../../src/art/FoxOwl';
import { GardenAt } from '../../src/art/Garden';
import { CatFromBehind } from '../../src/art/Cat';
import { CAT_BACK_PAW } from '../../src/art/catBackArt';
import { Crystal } from '../../src/art/Crystal';
import { KoiFish, Petal } from '../../src/art/KoiGarden';
import { hexPath } from '../../src/sky/stars';

export type NewBack =
  | 'driftSea' | 'driftArctic' | 'driftHoney' | 'driftWoodland' | 'driftCats' | 'driftDogs'
  | 'paddle' | 'cushion' | 'firstSnow' | 'dogBed' | 'stickHunt' | 'koiDogs';

const DRIFT_BG = '#4A4744';
const DRIFT_BORDER = 'rgba(234,244,241,.5)';
export const NEW_BACKS: Record<NewBack, { name: string; bg: string; border: string }> = {
  driftSea: { name: 'Driftwood shore', bg: DRIFT_BG, border: DRIFT_BORDER },
  driftArctic: { name: 'Driftwood shore', bg: DRIFT_BG, border: DRIFT_BORDER },
  driftHoney: { name: 'Driftwood shore', bg: DRIFT_BG, border: DRIFT_BORDER },
  driftWoodland: { name: 'Driftwood shore', bg: DRIFT_BG, border: DRIFT_BORDER },
  driftCats: { name: 'Tide watch', bg: DRIFT_BG, border: DRIFT_BORDER },
  driftDogs: { name: 'Driftwood shore', bg: DRIFT_BG, border: DRIFT_BORDER },
  paddle: { name: 'Paddle', bg: '#123B45', border: 'rgba(255,241,194,.45)' },
  cushion: { name: 'Princess cushion', bg: '#8A2E4A', border: 'rgba(255,226,214,.5)' },
  firstSnow: { name: 'First snow', bg: '#1F4775', border: 'rgba(220,235,250,.55)' },
  dogBed: { name: 'Dog bed', bg: '#6E4A2C', border: 'rgba(242,179,61,.55)' },
  stickHunt: { name: 'Stick hunt', bg: '#12301F', border: 'rgba(220,240,214,.45)' },
  koiDogs: { name: 'Koi garden', bg: '#1F4A47', border: 'rgba(243,222,214,.55)' },
};

/** Top-left for a character `size` wide centered on cx with the bottom of its viewBox on `bottom`. */
const standing = (cx: number, bottom: number, size: number) => ({ x: cx - size / 2, y: bottom - size * ASPECT, size });

type Place = { x: number; y: number; size: number };
const Pug = ({ place, hat }: { place: Place; hat?: 'queen' }) => <GardenAt kind="dog" suit="hearts" eyes="open" hat={hat} {...place} />;

/** Something drawn in a character's own 64-wide frame, over the character placed the same way (a scarf, say). */
const Over = ({ place, children }: { place: Place; children: React.ReactNode }) => (
  <svg x={place.x} y={place.y} width={place.size} height={place.size * ASPECT} viewBox={VIEWBOX} overflow="visible">{children}</svg>
);

function Stars({ spots, color = '#FFF4D6', opacity = 0.8 }: { spots: [number, number, number][]; color?: string; opacity?: number }) {
  return <>{spots.map(([cx, cy, r]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill={color} opacity={opacity} />)}</>;
}

const heart = (x: number, y: number, r: number) =>
  `M${x} ${y + r * 0.9} C${x - r * 1.6} ${y - r * 0.2} ${x - r * 0.9} ${y - r * 1.4} ${x} ${y - r * 0.5} C${x + r * 0.9} ${y - r * 1.4} ${x + r * 1.6} ${y - r * 0.2} ${x} ${y + r * 0.9} Z`;

// ---------- Driftwood shore (every deck) ----------

const SEA = '#6FAAA2';
const SEA_DEEP = '#5A938C';
const FOAM = '#EAF4F1';
const SAND = '#B9B3AA';
const WET_SAND = '#A49E95';
const LOG = '#E4DED5';
const GRAIN = '#A8A096';

function Gull({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return <path d={`M${x - 6 * s} ${y} q${3 * s} ${-3.2 * s} ${6 * s} 0 q${3 * s} ${-3.2 * s} ${6 * s} 0`} fill="none" stroke={FOAM} strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />;
}

/** A pale driftwood log from x0 to x1 with its top at `top`, a broken branch stub and its end grain on the left. */
function Log({ x0, x1, top, h }: { x0: number; x1: number; top: number; h: number }) {
  const mid = top + h / 2;
  return (
    <>
      <path d={`M${x1 - 18} ${top + 1} l10 -10 l3 2 l-7 9 Z`} fill={LOG} />
      <path d={`M${x0 + h / 2} ${top} L${x1 - 6} ${top + 1.5} Q${x1} ${mid} ${x1 - 6} ${top + h - 0.5} L${x0 + h / 2} ${top + h} Z`} fill={LOG} />
      <g fill="none" stroke={GRAIN} strokeWidth={1} strokeLinecap="round" opacity={0.8}>
        <path d={`M${x0 + 14} ${mid - 2} C${x0 + 34} ${mid - 4} ${x0 + 48} ${mid} ${x1 - 26} ${mid - 3}`} />
        <path d={`M${x0 + 22} ${mid + 3} C${x0 + 40} ${mid + 5} ${x1 - 36} ${mid + 1} ${x1 - 12} ${mid + 3}`} />
      </g>
      <ellipse cx={x0 + h / 2} cy={mid} rx={h * 0.32} ry={h / 2} fill="#F2EEE8" />
      <ellipse cx={x0 + h / 2} cy={mid} rx={h * 0.18} ry={h * 0.28} fill="none" stroke={GRAIN} strokeWidth={0.9} />
    </>
  );
}

/** A gull gliding low, seen from below: white wings bent at the wrist and a little body. */
function LowGull({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-11 -1 Q-6 -6 -1.5 -1 L1.5 -1 Q6 -6 11 -1 Q6 -3.4 1.6 1.2 L-1.6 1.2 Q-6 -3.4 -11 -1 Z" fill="#FAF8F4" />
      <ellipse cx={0} cy={0.6} rx={1.8} ry={2.6} fill="#FAF8F4" />
      <path d="M-11 -1 l-1.6 1.2 M11 -1 l1.6 1.2" stroke="#5F5B57" strokeWidth={1} strokeLinecap="round" />
    </g>
  );
}

function DriftFriend({ back, place }: { back: NewBack; place: Place }) {
  switch (back) {
    case 'driftSea': return <CreatureAt kind="octopus" color="#EE8C9E" eyes="happy" {...place} />;
    case 'driftArctic': return <FoxOwlAt kind="fox" suit="hearts" eyes="happy" {...place} />;
    case 'driftHoney': return <GardenAt kind="sloth" suit="hearts" eyes="happy" {...place} />;
    case 'driftWoodland': return <GardenAt kind="mushroom" suit="hearts" eyes="happy" grass={false} {...place} />;
    default: return <Pug place={place} />;
  }
}

function DriftwoodShore({ back, detailed }: { back: NewBack; detailed: boolean }) {
  const uid = useId().replace(/:/g, '');
  const sea = detailed ? 92 : 104;
  const shore = detailed ? 128 : 140;
  const logTop = detailed ? 156 : 160;
  const cat = detailed ? 0.7 : 0.82;
  return (
    <>
      <circle cx={detailed ? 104 : 70} cy={detailed ? 54 : 58} r={detailed ? 22 : 30} fill="#F1EBDF" opacity={0.1} />
      <circle cx={detailed ? 104 : 70} cy={detailed ? 54 : 58} r={detailed ? 15 : 21} fill="#F1EBDF" opacity={0.12} />
      <circle cx={detailed ? 104 : 70} cy={detailed ? 54 : 58} r={detailed ? 9 : 13} fill="#F1EBDF" opacity={0.9} />
      {detailed && <><Gull x={34} y={40} /><Gull x={52} y={30} s={0.7} /><Gull x={82} y={46} s={0.8} /></>}
      <rect x={0} y={sea} width={140} height={60} fill={SEA_DEEP} />
      <path d={`M0 ${sea + 8} C30 ${sea + 4} 60 ${sea + 11} 140 ${sea + 6} L140 ${shore} L0 ${shore} Z`} fill={SEA} />
      <g fill="none" stroke={FOAM} strokeWidth={detailed ? 1.4 : 2.2} strokeLinecap="round" opacity={0.75}>
        <path d={`M10 ${sea + 18} q8 -3 16 0 t16 0`} />
        <path d={`M84 ${sea + 24} q8 -3 16 0 t16 0`} />
      </g>
      <path d={`M0 ${shore - 2} C20 ${shore - 7} 44 ${shore + 2} 70 ${shore - 3} S118 ${shore - 6} 140 ${shore - 1} L140 196 L0 196 Z`} fill={WET_SAND} />
      <path d={`M0 ${shore - 4} C20 ${shore - 9} 44 ${shore} 70 ${shore - 5} S118 ${shore - 8} 140 ${shore - 3}`} fill="none" stroke={FOAM} strokeWidth={detailed ? 2.4 : 3} strokeLinecap="round" />
      <path d={`M0 ${shore + 8} C30 ${shore + 4} 60 ${shore + 12} 140 ${shore + 6} L140 196 L0 196 Z`} fill={SAND} />
      {detailed && (
        <g>
          {([[20, 178, 4, 2.6, '#A8A39C'], [30, 184, 2.6, 1.8, '#8F8B86'], [114, 182, 3.6, 2.4, '#8F8B86'], [124, 174, 2.4, 1.6, '#BDB8B0'], [100, 188, 2.2, 1.5, '#A8A39C'], [16, 148, 2.4, 1.6, '#A8A39C']] as const)
            .map(([cx, cy, rx, ry, fill]) => <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} />)}
          <g transform="translate(118 150) rotate(-15)">
            <path d="M0 4 L-5 -1.5 C-4 -5 4 -5 5 -1.5 Z" fill="#F2D6CC" />
            <path d="M0 4 L-2.4 -3.4 M0 4 L0 -4 M0 4 L2.4 -3.4" stroke="#D9B3A6" strokeWidth={0.6} />
          </g>
        </g>
      )}
      <Log x0={detailed ? 26 : 18} x1={detailed ? 116 : 124} top={logTop} h={detailed ? 13 : 16} />
      {back === 'driftCats' ? (
        // The Siamese on the log seen from behind, watching the tide, reaching for a gull gliding low
        <>
          <LowGull x={70 + CAT_BACK_PAW[0] * cat + 4} y={logTop + 4 + CAT_BACK_PAW[1] * cat - 6} />
          <g transform={`translate(70 ${logTop + 4}) scale(${cat})`}><CatFromBehind suit="clubs" uid={`${uid}-cat`} /></g>
        </>
      ) : (
        <DriftFriend back={back} place={standing(70, logTop + 4, detailed ? 58 : 74)} />
      )}
    </>
  );
}

// ---------- Paddle (Pug + Terrier, Lagoon) ----------

const RING = '#F29A8A';

function Paddle({ detailed }: { detailed: boolean }) {
  const size = detailed ? 66 : 84;
  const water = detailed ? 128 : 136;
  const place = standing(70, water + 22, size);
  const [rx, ry, w] = detailed ? [33, 9, 9] : [42, 11, 11];
  const ring = (half: 'back' | 'front') => {
    const d = half === 'back' ? `M${70 - rx} ${water} A${rx} ${ry} 0 0 1 ${70 + rx} ${water}` : `M${70 - rx} ${water} A${rx} ${ry} 0 0 0 ${70 + rx} ${water}`;
    return (
      <g fill="none" strokeLinecap="butt">
        <path d={d} stroke={RING} strokeWidth={w} />
        <path d={d} stroke="#FFF6EE" strokeWidth={w} strokeDasharray={`${w * 0.9} ${w * 1.6}`} />
      </g>
    );
  };
  return (
    <>
      {detailed && <Stars spots={[[24, 24, 1.4], [44, 40, 1], [104, 22, 1.4], [120, 52, 1.1], [28, 70, 1], [86, 34, 1]]} />}
      {ring('back')}
      <Pug place={place} />
      <path d={`M0 ${water} C20 ${water - 3} 40 ${water + 3} 70 ${water} S120 ${water - 3} 140 ${water} L140 196 L0 196 Z`} fill="#1C5560" />
      {ring('front')}
      <g fill="none" stroke="#CFE8E1" strokeWidth={detailed ? 1.2 : 1.8} opacity={0.6}>
        <ellipse cx={70} cy={water + 6} rx={rx + 10} ry={ry + 4} />
        {detailed && <ellipse cx={70} cy={water + 10} rx={rx + 22} ry={ry + 8} opacity={0.6} />}
      </g>
      {detailed && (
        <>
          <circle cx={114} cy={water + 22} r={6} fill="#D7E36A" />
          <path d={`M109 ${water + 19} q5 4 10 0`} fill="none" stroke="#FFFFFF" strokeWidth={1} />
          <ellipse cx={114} cy={water + 28} rx={9} ry={2.4} fill="none" stroke="#CFE8E1" strokeWidth={1} opacity={0.6} />
          <g fill="none" stroke="#CFE8E1" strokeWidth={1} opacity={0.4}>
            <path d={`M16 ${water + 40} q8 -3 16 0`} /><path d={`M96 ${water + 50} q8 -3 16 0`} /><path d={`M40 ${water + 56} q8 -3 16 0`} />
          </g>
        </>
      )}
    </>
  );
}

// ---------- Princess cushion (Pug + Terrier, Coral Reef) ----------

function Cushion({ detailed }: { detailed: boolean }) {
  const [x0, x1, top, bottom] = detailed ? [24, 116, 146, 180] : [16, 124, 150, 190];
  const size = detailed ? 64 : 80;
  const tassel = (x: number, y: number) => (
    <g fill="#F2C14E">
      <circle cx={x} cy={y} r={2.4} />
      <path d={`M${x - 2.2} ${y + 1.5} L${x + 2.2} ${y + 1.5} L${x + 3} ${y + 9} L${x - 3} ${y + 9} Z`} />
    </g>
  );
  const mid = (top + bottom) / 2;
  return (
    <>
      {detailed && (
        <g fill="#FFC2CF" opacity={0.7}>
          <path d={heart(26, 40, 6)} /><path d={heart(112, 30, 5)} /><path d={heart(118, 84, 4)} /><path d={heart(22, 96, 4)} /><path d={heart(70, 22, 3.5)} />
        </g>
      )}
      {detailed && <Stars spots={[[46, 30, 1.2], [96, 52, 1.2], [30, 66, 1], [108, 110, 1]]} color="#FFE2D6" />}
      <path d={`M${x0} ${top + 4} Q${x0} ${top} ${x0 + 6} ${top} Q70 ${top + 6} ${x1 - 6} ${top} Q${x1} ${top} ${x1} ${top + 4} Q${x1 - 4} ${mid} ${x1} ${bottom - 4} Q${x1} ${bottom} ${x1 - 6} ${bottom} Q70 ${bottom - 5} ${x0 + 6} ${bottom} Q${x0} ${bottom} ${x0} ${bottom - 4} Q${x0 + 4} ${mid} ${x0} ${top + 4} Z`} fill="#F3A6B6" />
      <path d={`M${x0 + 8} ${bottom - 5} Q70 ${bottom - 9} ${x1 - 8} ${bottom - 5}`} fill="none" stroke="#D97C91" strokeWidth={1.2} />
      {[x0, x1].flatMap((x) => [top, bottom].map((y) => <g key={`${x}-${y}`}>{tassel(x, y)}</g>))}
      <Pug place={standing(70, top + 20, size)} hat="queen" />
      {detailed && <g fill="#D97C91"><circle cx={44} cy={mid + 4} r={1.6} /><circle cx={96} cy={mid + 4} r={1.6} /></g>}
    </>
  );
}

// ---------- First snow (Pug + Terrier, Winter) ----------

const SNOW = '#F5F8FC';

/** A knit scarf round the terrier's neck, in its own frame (the head ends at 31, the body starts at 28). */
function Scarf() {
  return (
    <g>
      <path d="M33 31.5 L38.5 44 L33.8 45 L30 33 Z" fill="#D9534F" />
      <path d="M34 45 l0.6 2.4 M36 44.6 l0.8 2.2 M38 44.2 l0.9 2" stroke="#D9534F" strokeWidth={0.9} strokeLinecap="round" />
      <path d="M16.5 30 Q28.5 33.6 41 29.6 L41.6 34.4 Q28.5 38.6 16 34.6 Z" fill="#E4605B" />
      <g stroke="#F6EFE4" strokeWidth={0.9} opacity={0.9}>
        <path d="M21 31.6 L20.6 35.8 M26 32.4 L25.8 36.8 M31 32.6 L31 36.8 M36 31.8 L36.3 36" />
        <path d="M31.4 37.6 L35.6 37 M33 41.4 L37.2 40.6" />
      </g>
    </g>
  );
}

function FirstSnow({ detailed }: { detailed: boolean }) {
  const ground = detailed ? 158 : 162;
  const place = standing(70, ground + 8, detailed ? 62 : 80);
  const crystals: [number, number, number][] = detailed
    ? [[28, 34, 14], [108, 28, 12], [70, 20, 9], [20, 84, 10], [120, 78, 12], [44, 58, 7], [100, 106, 8]]
    : [[30, 38, 18], [110, 32, 16]];
  return (
    <>
      {crystals.map(([x, y, s]) => <Crystal key={`${x}-${y}`} x={x - s / 2} y={y - s / 2} size={s} color="#DCEBFA" />)}
      {detailed && <Stars spots={[[56, 40, 1.6], [86, 64, 1.4], [34, 110, 1.4], [114, 132, 1.6], [62, 84, 1.2]]} color={SNOW} opacity={0.8} />}
      <path d={`M0 ${ground} C30 ${ground - 10} 60 ${ground + 2} 90 ${ground - 4} S130 ${ground - 8} 140 ${ground - 2} L140 196 L0 196 Z`} fill="#C9D9EA" />
      <path d={`M0 ${ground + 8} C40 ${ground} 90 ${ground + 12} 140 ${ground + 4} L140 196 L0 196 Z`} fill={SNOW} />
      {detailed && (
        <g fill={SNOW}>
          <circle cx={24} cy={ground + 2} r={6} /><circle cx={33} cy={ground + 4} r={5} /><circle cx={28} cy={ground - 5} r={4.6} />
        </g>
      )}
      <GardenAt kind="dog" suit="clubs" eyes="open" {...place} />
      <Over place={place}><Scarf /></Over>
    </>
  );
}

// ---------- Dog bed (Pug + Terrier, Honeycomb) ----------

const BED = '#E9B872';
const BED_SHADE = '#C8914A';

function DogBed({ detailed }: { detailed: boolean }) {
  const cy = detailed ? 160 : 166;
  const [rx, ry] = detailed ? [56, 20] : [64, 24];
  const pug = standing(detailed ? 52 : 48, cy + 8, detailed ? 46 : 56);
  const terrier = standing(detailed ? 90 : 94, cy + 8, detailed ? 48 : 58);
  return (
    <>
      {[1, 0.7, 0.42].map((k) => <circle key={k} cx={70} cy={detailed ? 64 : 70} r={(detailed ? 50 : 58) * k} fill="#F2B33D" opacity={0.07} />)}
      {detailed && (
        <g fill="none" stroke="#F2B33D" strokeWidth={1.2} opacity={0.35}>
          {([[22, 30], [34, 37], [22, 44], [118, 30], [106, 37], [118, 44], [118, 58]] as const).map(([x, y]) => <path key={`${x}-${y}`} d={hexPath(x, y, 7.6)} />)}
        </g>
      )}
      <ellipse cx={70} cy={cy - 6} rx={rx} ry={ry} fill={BED} />
      <ellipse cx={70} cy={cy - 2} rx={rx - 10} ry={ry - 7} fill="#F6E0B5" />
      <GardenAt kind="dog" suit="spades" eyes="open" {...terrier} />
      <Pug place={pug} />
      <path d={`M${70 - rx} ${cy - 6} A${rx} ${ry} 0 0 0 ${70 + rx} ${cy - 6} L${70 + rx - 4} ${cy + 8} A${rx - 4} ${ry - 2} 0 0 1 ${70 - rx + 4} ${cy + 8} Z`} fill={BED} />
      <path d={`M${70 - rx + 8} ${cy + 4} A${rx - 8} ${ry - 4} 0 0 0 ${70 + rx - 8} ${cy + 4}`} fill="none" stroke={BED_SHADE} strokeWidth={1} strokeDasharray="3 2.4" />
      <path d={`M${70 - rx + 4} ${cy + 8} A${rx - 4} ${ry - 2} 0 0 0 ${70 + rx - 4} ${cy + 8}`} fill="none" stroke={BED_SHADE} strokeWidth={detailed ? 2 : 2.6} />
      {detailed && (
        <g transform="translate(112 186) rotate(-12)" fill="#FFF3DC">
          <rect x={-7} y={-2} width={14} height={4} rx={2} />
          <circle cx={-7} cy={-2.2} r={2.6} /><circle cx={-7} cy={2.2} r={2.6} /><circle cx={7} cy={-2.2} r={2.6} /><circle cx={7} cy={2.2} r={2.6} />
        </g>
      )}
    </>
  );
}

// ---------- Stick hunt (Pug + Terrier, Forest) ----------

function Fern({ x, base, h, flip = false }: { x: number; base: number; h: number; flip?: boolean }) {
  const s = flip ? -1 : 1;
  const leaves = Array.from({ length: 7 }, (_, i) => {
    const t = 0.18 + i * 0.12;
    const y = base - h * t;
    const len = 9 * (1 - t * 0.7);
    return <path key={i} d={`M${x + s * t * 6} ${y} q${s * len * 0.6} ${-len * 0.5} ${s * len} ${-len * 0.2} M${x + s * t * 6} ${y} q${-s * len * 0.6} ${-len * 0.6} ${-s * len * 0.9} ${-len * 0.4}`} />;
  });
  return (
    <g fill="none" stroke="#4E8A5A" strokeWidth={2.2} strokeLinecap="round">
      <path d={`M${x} ${base} Q${x + s * 4} ${base - h * 0.6} ${x + s * 12} ${base - h}`} />
      {leaves}
    </g>
  );
}

function StickHunt({ detailed }: { detailed: boolean }) {
  const ground = detailed ? 162 : 166;
  const place = standing(70, ground + 2, detailed ? 62 : 80);
  const glow = (x: number, y: number) => (
    <g key={`${x}-${y}`}><circle cx={x} cy={y} r={5} fill="#F7E07A" opacity={0.18} /><circle cx={x} cy={y} r={1.6} fill="#F7E07A" /></g>
  );
  return (
    <>
      {(detailed ? [[30, 40], [108, 32], [92, 70], [22, 96], [118, 110], [52, 24]] : [[30, 44], [110, 40]]).map(([x, y]) => glow(x, y))}
      {detailed && <><Fern x={16} base={ground + 4} h={62} /><Fern x={124} base={ground + 4} h={56} flip /><Fern x={30} base={ground + 6} h={40} flip /></>}
      <path d={`M0 ${ground} C30 ${ground - 8} 100 ${ground - 8} 140 ${ground} L140 196 L0 196 Z`} fill="#2F5538" />
      <path d={`M0 ${ground + 10} C40 ${ground + 4} 100 ${ground + 14} 140 ${ground + 8} L140 196 L0 196 Z`} fill="#3E6B47" />
      <GardenAt kind="dog" suit="spades" eyes="open" {...place} />
      <g transform={`translate(70 ${ground + (detailed ? 6 : 10)}) rotate(-6)`}>
        <path d={detailed ? 'M-34 0 L34 0' : 'M-44 0 L44 0'} stroke="#8A6A48" strokeWidth={detailed ? 5 : 7} strokeLinecap="round" />
        <path d={detailed ? 'M14 -1 l8 -7' : 'M18 -1 l10 -9'} stroke="#8A6A48" strokeWidth={detailed ? 3 : 4} strokeLinecap="round" />
        <path d={detailed ? 'M22 -8 c4 -4 9 -3 9 -3 c-2 4 -6 5 -9 3 Z' : 'M28 -10 c5 -5 11 -4 11 -4 c-2 5 -7 6 -11 4 Z'} fill="#7CC08A" />
        <path d={detailed ? 'M-24 -1 l6 0 M-6 1 l7 0' : 'M-30 -1 l8 0 M-8 1 l9 0'} stroke="#6E5236" strokeWidth={1} strokeLinecap="round" />
      </g>
    </>
  );
}

// ---------- Koi garden, with the fawn pug on the rock (Pug + Terrier, Koi Garden) ----------

function PetalAt({ x, y, r, s = 1 }: { x: number; y: number; r: number; s?: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}><Petal color="#F4B8C4" opacity={0.85} /></g>;
}

function KoiDogs({ detailed }: { detailed: boolean }) {
  const rockY = detailed ? 178 : 180;
  return (
    <>
      <circle cx={70} cy={detailed ? 110 : 104} r={detailed ? 58 : 66} fill="#2A6159" />
      {detailed ? (
        <>
          <KoiFish kind="kohaku" x={46} y={100} a={20} s={26} />
          <KoiFish kind="orange" x={110} y={122} a={160} s={20} />
          <path d="M104 78 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 Z M104 78 L101.5 70 L106.5 70 Z" fill="#7CC08A" fillRule="evenodd" />
          <PetalAt x={28} y={32} r={20} /><PetalAt x={112} y={24} r={-30} s={0.9} /><PetalAt x={84} y={50} r={70} s={0.8} />
          <PetalAt x={22} y={72} r={140} s={0.9} /><PetalAt x={120} y={98} r={10} s={0.8} />
        </>
      ) : (
        <KoiFish kind="kohaku" x={70} y={88} a={0} s={40} />
      )}
      <ellipse cx={70} cy={rockY + 2} rx={detailed ? 46 : 54} ry={detailed ? 14 : 16} fill="#9EA39C" />
      <ellipse cx={70} cy={rockY - 1} rx={detailed ? 42 : 50} ry={detailed ? 11 : 13} fill="#C3C6C0" />
      <Pug place={standing(70, rockY + 2, detailed ? 62 : 74)} />
    </>
  );
}

export function NewBackArt({ back, detailed }: { back: NewBack; detailed: boolean }) {
  switch (back) {
    case 'paddle': return <Paddle detailed={detailed} />;
    case 'cushion': return <Cushion detailed={detailed} />;
    case 'firstSnow': return <FirstSnow detailed={detailed} />;
    case 'dogBed': return <DogBed detailed={detailed} />;
    case 'stickHunt': return <StickHunt detailed={detailed} />;
    case 'koiDogs': return <KoiDogs detailed={detailed} />;
    default: return <DriftwoodShore back={back} detailed={detailed} />;
  }
}

/** The card's frame, as CardBack draws it. */
export function NewBackCard({ back, width }: { back: NewBack; width: number }) {
  const clip = useId().replace(/:/g, '');
  const s = 140 / width;
  const compact = width < 80;
  const { bg, border } = NEW_BACKS[back];
  const inset = compact ? 4 * s : 8;
  return (
    <svg width={width} height={(width * 196) / 140} viewBox="0 0 140 196" role="img" aria-label={`Face-down card, ${NEW_BACKS[back].name}`}>
      <defs><clipPath id={clip}><rect width={140} height={196} rx={compact ? 8 * s : 14} /></clipPath></defs>
      <g clipPath={`url(#${clip})`}>
        <rect width={140} height={196} fill={bg} />
        <NewBackArt back={back} detailed={!compact} />
      </g>
      <rect x={inset} y={inset} width={140 - 2 * inset} height={196 - 2 * inset} rx={compact ? 5 * s : 9} fill="none" stroke={border} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
