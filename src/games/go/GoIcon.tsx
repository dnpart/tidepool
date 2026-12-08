import { Stone } from './Board';

/** A little pond board: a few lines on the water, a cream stone and an ink one. */
export function GoIcon({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect x={2} y={2.5} width={36} height={36} rx={10} fill="#BDB29D" />
      <rect x={2} y={1.5} width={36} height={36} rx={10} fill="#DCD3C1" />
      <rect x={5.5} y={5} width={29} height={29} rx={7} fill="#B9E1E3" />
      <g stroke="#FFFFFF" strokeWidth={1.4} strokeLinecap="round">
        {[11, 19.5, 28].map((v) => (
          <g key={v}>
            <line x1={9} y1={v} x2={31} y2={v} />
            <line x1={v + 0.5} y1={8.5} x2={v + 0.5} y2={30.5} />
          </g>
        ))}
      </g>
      <Stone seat={1} x={20} y={19.5} r={5.4} />
      <Stone seat={0} x={11.5} y={28} r={5.4} />
    </svg>
  );
}
