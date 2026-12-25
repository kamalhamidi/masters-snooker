import { getI18n } from "@/lib/i18n/server";
import type { Metadata } from "next";
import Link from "next/link";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { RankBall } from "@/components/ui/rank-ball";

export async function generateMetadata(): Promise<Metadata> {
  const { tr } = await getI18n();
  return { title: tr("Leaderboard") };
}
export const revalidate = 30;

const PERIODS = [
  { key: "all", label: "All-time" },
  { key: "month", label: "This month" },
  { key: "week", label: "This week" },
] as const;

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const [{ tr, locale }, session, { period }] = await Promise.all([
    getI18n(),
    auth(),
    searchParams,
  ]);
  const myId = session?.user.playerId;
  const active = PERIODS.some((p) => p.key === period) ? period! : "all";

  // Compute period filter date upfront
  const since = new Date();
  if (active === "week") since.setDate(since.getDate() - 7);
  else if (active === "month") since.setMonth(since.getMonth() - 1);
  else since.setFullYear(2000);

  // Fire all 3 independent queries in parallel
  const [players, deltas, winCounts] = await Promise.all([
    prisma.player.findMany({
      orderBy: { points: "desc" },
      take: 50,
      include: {
        user: { select: { name: true, avatarUrl: true } },
        badges: {
          include: { badge: true },
          take: 3,
          orderBy: { unlockedAt: "desc" },
        },
      },
    }),
    prisma.pointsHistory.groupBy({
      by: ["playerId"],
      where: { createdAt: { gte: since } },
      _sum: { delta: true },
    }),
    prisma.match.groupBy({
      by: ["winnerId"],
      where: { status: "COMPLETED", winnerId: { not: null } },
      _count: true,
    }),
  ]);

  const deltaMap = new Map(deltas.map((d) => [d.playerId, d._sum.delta ?? 0]));
  const winsMap = new Map(winCounts.map((w) => [w.winnerId, w._count]));

  const podium = players.slice(0, 3);
  const rest = players.slice(3);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl tracking-wide">
          {tr("Leaderboard")}
        </h1>
        <p className="text-sm text-muted">
          {tr(
            "Elo-style ranking — every ranked frame counts. Beat above your weight to climb faster.",
          )}
        </p>
      </div>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {PERIODS.map((p) => (
          <Link
            key={p.key}
            href={`/leaderboard?period=${p.key}`}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              active === p.key
                ? "border-emerald-accent bg-emerald-accent/15 text-emerald-bright"
                : "border-border text-muted hover:border-border-strong hover:text-foreground",
            )}
          >
            {tr(p.label)}
          </Link>
        ))}
      </div>

      {/* Podium */}
      <ol className="felt-texture grid grid-cols-3 items-end rounded-2xl px-2 pt-6 text-white sm:px-8 sm:pt-8">
        {[podium[1], podium[0], podium[2]].map((p, i) => {
          if (!p) return <li key={i} aria-hidden />;
          const place = i === 1 ? 1 : i === 0 ? 2 : 3;
          return (
            <li
              key={p.id}
              className="flex min-w-0 flex-col items-center px-1 text-center sm:px-4"
            >
              <Avatar
                name={p.user.name}
                src={p.user.avatarUrl}
                size={place === 1 ? "lg" : "md"}
                className={place === 1 ? "ring-2 ring-gold" : ""}
              />
              <p
                className={cn(
                  "mt-3 w-full font-semibold leading-snug",
                  place === 1 ? "text-sm sm:text-lg" : "text-sm",
                )}
              >
                {p.user.name}
                {p.id === myId && (
                  <span className="block text-xs font-medium text-white/85">
                    {tr("You")}
                  </span>
                )}
              </p>
              <p
                className={cn(
                  "font-display",
                  place === 1
                    ? "text-2xl text-[#ecd07a] sm:text-4xl"
                    : "text-xl sm:text-2xl",
                )}
              >
                {p.points.toLocaleString(locale)}
              </p>
              {/* Steps of the podium, topped by the ball for that place */}
              <div
                className={cn(
                  "mt-4 flex w-full justify-center rounded-t-lg bg-black/25 pt-3",
                  place === 1 ? "h-28" : place === 2 ? "h-20" : "h-16",
                )}
              >
                <RankBall rank={place} size="lg" />
              </div>
            </li>
          );
        })}
      </ol>

      {/* Table / cards */}
      <Card className="overflow-hidden p-0">
        <ol>
          {rest.map((p, i) => {
            const rank = i + 4;
            const delta = deltaMap.get(p.id) ?? 0;
            return (
              <li
                key={p.id}
                className={cn(
                  "flex items-center gap-3 border-b border-border px-4 py-3 last:border-0 sm:gap-4 sm:px-6",
                  p.id === myId && "bg-emerald-accent/12",
                )}
              >
                <RankBall rank={rank} />
                <Avatar
                  name={p.user.name}
                  src={p.user.avatarUrl}
                  size="sm"
                  className="hidden sm:flex"
                />
                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline gap-2 text-sm font-semibold">
                    <span className="truncate">{p.user.name}</span>
                    {p.id === myId && (
                      <span className="shrink-0 text-xs font-medium text-emerald-bright">
                        {tr("You")}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-muted">
                    {tr("{wins} wins, level {level}", {
                      wins: winsMap.get(p.id) ?? 0,
                      level: p.level,
                    })}
                    <span className="ms-2 hidden sm:inline">
                      {p.badges.map((b) => b.badge.icon).join(" ")}
                    </span>
                  </p>
                </div>
                {p.trustBadge && (
                  <Badge variant="emerald" className="hidden sm:inline-flex">
                    {tr("trusted")}
                  </Badge>
                )}
                <span
                  className={cn(
                    "flex w-14 items-center justify-end gap-1 text-xs font-semibold",
                    delta > 0
                      ? "text-emerald-bright"
                      : delta < 0
                        ? "text-live"
                        : "text-faint",
                  )}
                >
                  {delta > 0 ? (
                    <TrendingUp size={13} />
                  ) : delta < 0 ? (
                    <TrendingDown size={13} />
                  ) : (
                    <Minus size={13} />
                  )}
                  {delta !== 0 && Math.abs(delta)}
                </span>
                <span className="w-16 text-end font-display text-lg">
                  {p.points.toLocaleString(locale)}
                </span>
              </li>
            );
          })}
        </ol>
      </Card>
    </div>
  );
}
