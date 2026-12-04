// Mockup (Dec 2): the dog cards laid out exactly as src/cards/Card.tsx lays out every deck (same 140 × 196 card, corner
// index, pips, peeking character, Ace suit, face card frame, compact play layout), with the Pug + Terrier colors, so
// they can sit beside the other decks' real cards. When the deck goes into the app, Card.tsx draws it and this goes.
import { useId } from 'react';
import type { Suit } from '../../src/cards/deck';
import type { Hat } from '../../src/art/Creature';
import { SuitPath } from '../../src/art/Suit';
import styles from '../../src/cards/Card.module.css';
import { DOG_KIND, DogArt, type DogProps } from './Dog';

export interface DogSuitColors {
  symbol: string; rank: string; rankHigh: string; ace: { color: string; opacity: number }; tint: string; frame: string; faceInk?: string;
}
/**
 * The deck's colors, in the same shape as DECKS in decks.ts. The pale dogs have no outline (the owner), so their royals
 * sit on deep tints with cream letters, like the Cats deck's Siamese: deep rose for the fawn pug (5.1:1), deep slate for
 * the white terrier (7.1:1), deep green for the wheaten (5.4:1), cream 8:1 or more; the black pug shows on pale peach
 * (4.8:1). The deep suits' Aces are solid too.
 */
export const DOG_DECK: { face: string; border: string; suits: Record<Suit, DogSuitColors> } = {
  face: '#FDFBF7',
  border: '#DDD3C6',
  suits: {
    hearts: {
      symbol: '#B03A48', rank: '#A0313F', rankHigh: '#7E2532', ace: { color: '#6E3440', opacity: 1 }, tint: '#6E3440', frame: '#D99AA4',
      faceInk: '#FFFDF5',
    },
    diamonds: { symbol: '#AE5220', rank: '#9C471A', rankHigh: '#78360F', ace: { color: '#F0AE78', opacity: 0.3 }, tint: '#F5E3CD', frame: '#D6A577' },
    spades: {
      symbol: '#2F3340', rank: '#2F3340', rankHigh: '#2F3340', ace: { color: '#3B4252', opacity: 1 }, tint: '#3B4252', frame: '#A3AAC0',
      faceInk: '#FFFDF5',
    },
    clubs: {
      symbol: '#33493A', rank: '#33493A', rankHigh: '#2A3D30', ace: { color: '#35503F', opacity: 1 }, tint: '#35503F', frame: '#9CBFA5',
      faceInk: '#FFFDF5',
    },
  },
};
/** The Jack's bow tie: the suit color; the black pug's is light, as on the black cat, where a dark one would vanish. */
export const tieFor = (suit: Suit) => (suit === 'diamonds' ? '#F5E3CD' : DOG_DECK.suits[suit].symbol);

const REF_W = 140, REF_H = 196, PIP_MIN_WIDTH = 80;
const RANK_EM: Record<string, number> = { A: 0.66, J: 0.5, Q: 0.7, K: 0.64, '10': 1.0 };
const rankWidthEm = (label: string) => RANK_EM[label] ?? 0.58;
const LABEL: Record<number, string> = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };
const labelOf = (rank: number) => LABEL[rank] ?? String(rank);

/** The drawing's top and bottom in viewBox units (ears, or the crown above them), to center it as Card.tsx does. */
function dogBounds(suit: Suit, hat?: Hat) {
  const pug = DOG_KIND[suit] === 'pug';
  const top = hat === 'king' ? (pug ? -2.3 : -0.7) : hat === 'queen' ? (pug ? -0.7 : 0) : pug ? 5.8 : 0;
  return { top, bottom: 60 };
}
function centeredTop(suit: Suit, hat: Hat | undefined, size: number, centerY: number) {
  const { top, bottom } = dogBounds(suit, hat);
  return centerY - ((top + bottom) / 2 + 8) * (size / 64);
}

const Dog = ({ x, y, size, ...p }: DogProps & { x: number; y: number; size: number }) => (
  <svg x={x} y={y} width={size} height={size * (68 / 64)} viewBox="0 -8 64 68" overflow="visible"><DogArt {...p} /></svg>
);

const PIPS: Record<number, [number, number][]> = {
  2: [[1, 0], [1, 1]], 3: [[1, 0], [1, 0.5], [1, 1]], 4: [[0, 0], [2, 0], [0, 1], [2, 1]],
  5: [[0, 0], [2, 0], [1, 0.5], [0, 1], [2, 1]], 6: [[0, 0], [2, 0], [0, 0.5], [2, 0.5], [0, 1], [2, 1]],
  7: [[0, 0], [2, 0], [1, 0.25], [0, 0.5], [2, 0.5], [0, 1], [2, 1]],
  8: [[0, 0], [2, 0], [1, 0.25], [0, 0.5], [2, 0.5], [1, 0.75], [0, 1], [2, 1]],
  9: [[0, 0], [2, 0], [0, 1 / 3], [2, 1 / 3], [1, 0.5], [0, 2 / 3], [2, 2 / 3], [0, 1], [2, 1]],
  10: [[0, 0], [2, 0], [1, 1 / 6], [0, 1 / 3], [2, 1 / 3], [0, 2 / 3], [2, 2 / 3], [1, 5 / 6], [0, 1], [2, 1]],
};
const PIP_X = [48, 70, 92], PIP_TOP = 42, PIP_BOTTOM = 122, PIP_SIZE = 20;

export function DogCard({ suit, rank, width, high = false }: { suit: Suit; rank: number; width: number; high?: boolean }) {
  const clipId = useId();
  const c = DOG_DECK.suits[suit];
  const s = REF_W / width;
  const compact = width < PIP_MIN_WIDTH;
  const radius = compact ? 8 * s : 14;
  const isFace = rank >= 11;
  const hat: Hat | undefined = rank === 12 ? 'queen' : rank === 13 ? 'king' : undefined;
  const props: DogProps = { suit, eyes: rank === 1 ? 'happy' : 'open', hat, bowtie: rank === 11 ? tieFor(suit) : undefined };
  const rankFill = isFace && c.faceInk ? c.faceInk : high ? c.rankHigh : c.rank;
  const suitFill = isFace && c.faceInk ? c.faceInk : c.symbol;
  const label = labelOf(rank);
  const inset = 0.75 * s;

  let art: React.ReactNode;
  if (compact) {
    const size = 78;
    art = <Dog {...props} size={size} x={REF_W / 2 - size / 2} y={centeredTop(suit, hat, size, 122)} />;
  } else if (rank === 1) {
    art = (
      <>
        <SuitPath suit={suit} color={c.ace.color} opacity={c.ace.opacity} size={116} x={12} y={40} />
        <Dog {...props} size={84} x={28} y={centeredTop(suit, undefined, 84, 100)} />
      </>
    );
  } else if (isFace) {
    const size = 58, scale = size / 64;
    const { top, bottom } = dogBounds(suit, hat);
    const artH = (bottom - top) * scale, gap = 5, suitSize = 18;
    const groupTop = REF_H / 2 - (artH + gap + suitSize) / 2;
    art = (
      <>
        <rect x={36} y={24} width={68} height={148} rx={10} fill="none" stroke={c.frame} strokeWidth={1.5} />
        <Dog {...props} size={size} x={REF_W / 2 - size / 2} y={groupTop - (top + 8) * scale} />
        <SuitPath suit={suit} color={suitFill} size={suitSize} x={REF_W / 2 - suitSize / 2} y={groupTop + artH + gap} />
      </>
    );
  } else {
    const size = 56;
    art = (
      <>
        {PIPS[rank].map(([col, row], i) => (
          <SuitPath key={i} suit={suit} color={c.symbol} size={PIP_SIZE} x={PIP_X[col] - PIP_SIZE / 2}
            y={PIP_TOP + row * (PIP_BOTTOM - PIP_TOP) - PIP_SIZE / 2} rotate={row > 0.5} />
        ))}
        <Dog {...props} size={size} x={REF_W / 2 - size / 2} y={REF_H - 0.6 * size * (68 / 64)} />
      </>
    );
  }
  const corner = (() => {
    const cx = 8 + (rankWidthEm(label) * 22) / 2;
    return (
      <g>
        <text x={cx} y={25} textAnchor="middle" fontSize={22} className={styles.rank} style={{ fill: rankFill }}>{label}</text>
        <SuitPath suit={suit} color={suitFill} size={15} x={cx - 7.5} y={29} />
      </g>
    );
  })();
  const strip = (() => {
    const rankPx = 13, suitPx = 10, left = 4, top = 3;
    const suitX = left + rankWidthEm(label) * rankPx + 1.5;
    return (
      <g>
        <text x={left * s} y={(top + rankPx * 0.74) * s} fontSize={rankPx * s} className={styles.rank} style={{ fill: rankFill }}>{label}</text>
        <SuitPath suit={suit} color={suitFill} size={suitPx * s} x={suitX * s} y={(top + rankPx * 0.37 - suitPx / 2) * s} />
      </g>
    );
  })();
  return (
    <svg width={width} height={width * (REF_H / REF_W)} viewBox={`0 0 ${REF_W} ${REF_H}`} role="img" aria-label={`${label} of ${suit}`} className={styles.card}>
      <defs><clipPath id={clipId}><rect width={REF_W} height={REF_H} rx={radius} /></clipPath></defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width={REF_W} height={REF_H} fill={isFace ? c.tint : DOG_DECK.face} />
        {art}
        {compact ? strip : (
          <>
            {corner}
            <g transform={`rotate(180 ${REF_W / 2} ${REF_H / 2})`}>{corner}</g>
          </>
        )}
      </g>
      <rect x={inset} y={inset} width={REF_W - 2 * inset} height={REF_H - 2 * inset} rx={radius - inset} fill="none"
        stroke={DOG_DECK.border} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
