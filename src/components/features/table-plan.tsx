/**
 * Plan view of a full-size table, baulk end on the left. Units are
 * millimetres of the regulation playing area (3569 × 1778), so every line and
 * spot sits where it does in the club. Balls are drawn slightly oversized to
 * stay readable at small widths.
 */
const W = 3569;
const H = 1778;
const MID = H / 2;
const BAULK = 737;
const D = 292;
const PINK = (W / 2 + W) / 2;
const R = 36;

const COLOURS = [
  { x: BAULK, y: MID - D, fill: "var(--ball-green)" },
  { x: BAULK, y: MID, fill: "var(--ball-brown)" },
  { x: BAULK, y: MID + D, fill: "var(--ball-yellow)" },
  { x: W / 2, y: MID, fill: "var(--ball-blue)" },
  { x: PINK, y: MID, fill: "var(--ball-pink)" },
  { x: W - 324, y: MID, fill: "var(--ball-black)" },
];

const REDS = Array.from({ length: 5 }, (_, row) =>
  Array.from({ length: row + 1 }, (_, i) => ({
    x: Math.round(PINK + 2 * R + 4 + row * R * 1.74),
    y: MID + (i * 2 - row) * (R + 1),
    fill: "var(--ball-red)",
  })),
).flat();

const POCKETS = [0, W / 2, W].flatMap((x) => [0, H].map((y) => ({ x, y })));

export function TablePlan({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox={`-150 -150 ${W + 300} ${H + 300}`}
      className={className}
    >
      <rect
        x={-150}
        y={-150}
        width={W + 300}
        height={H + 300}
        rx={120}
        fill="#2b1a10"
      />
      <rect x={-50} y={-50} width={W + 100} height={H + 100} fill="#0a4a27" />
      <rect width={W} height={H} fill="#14713f" />
      {POCKETS.map((p) => (
        <circle key={`${p.x}-${p.y}`} cx={p.x} cy={p.y} r={72} fill="#0d0907" />
      ))}
      <g fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={8}>
        <path d={`M${BAULK} 0V${H}`} />
        <path
          d={`M${BAULK} ${MID - D}A${D} ${D} 0 0 0 ${BAULK} ${MID + D}`}
        />
      </g>
      {[...COLOURS, ...REDS].map((b) => (
        <g key={`${b.x}-${b.y}`}>
          <circle cx={b.x + 9} cy={b.y + 12} r={R} fill="#000" opacity={0.28} />
          <circle cx={b.x} cy={b.y} r={R} fill={b.fill} />
          <circle
            cx={b.x - 11}
            cy={b.y - 13}
            r={9}
            fill="#fff"
            opacity={0.7}
          />
        </g>
      ))}
      {/* Cue ball, ready to break from the D */}
      <circle cx={BAULK - 60} cy={MID + 170} r={R} fill="#f5f0e1" />
    </svg>
  );
}
