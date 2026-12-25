import { cn } from "@/lib/utils";

/**
 * Ranks 1–7 wear the seven object balls in value order: first place is the
 * black (7 points), seventh is a red (1 point). Everyone else is a number.
 */
const BALLS = [
  "bg-[var(--ball-black)] text-white ring-1 ring-gold/70",
  "bg-[var(--ball-pink)] text-[#3a0f1c]",
  "bg-[var(--ball-blue)] text-white",
  "bg-[var(--ball-brown)] text-white",
  "bg-[var(--ball-green)] text-white",
  "bg-[var(--ball-yellow)] text-[#2e2203]",
  "bg-[var(--ball-red)] text-white",
];

const SIZES = {
  md: "h-8 w-8 text-sm",
  lg: "h-11 w-11 text-lg",
} as const;

export function RankBall({
  rank,
  size = "md",
  className,
}: {
  rank: number;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const ball = BALLS[rank - 1];
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-display",
        SIZES[size],
        ball ? cn("ball", ball) : "text-faint",
        className,
      )}
    >
      {rank}
    </span>
  );
}
