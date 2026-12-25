import { getI18n } from "@/lib/i18n/server";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import dynamic from "next/dynamic";
import {
  Swords,
  ArrowRight,
  ShieldCheck,
  ShieldAlert,
  QrCode,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensurePlayerProfile, isStaffRole } from "@/lib/player";
import {
  getPlayerCoreStats,
  getPointsSeries,
  getRankPosition,
  matchInclude,
} from "@/lib/queries";
import { levelProgress } from "@/lib/points";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { StatCounter } from "@/components/ui/stat-counter";
import { TablePlan } from "@/components/features/table-plan";
import { MatchRow } from "@/components/features/match-row";
import { buttonVariants } from "@/components/ui/button";

// Lazy-load the chart — it's a heavy client component (recharts ~140KB)
const PointsChart = dynamic(
  () =>
    import("@/components/charts/points-chart").then((m) => ({
      default: m.PointsChart,
    })),
  {
    loading: () => (
      <div className="h-56 w-full animate-pulse rounded-xl bg-surface/50" />
    ),
  },
);

export async function generateMetadata(): Promise<Metadata> {
  const { tr } = await getI18n();
  return { title: tr("Dashboard") };
}

export default async function DashboardPage() {
  const { tr, locale } = await getI18n();

  const session = await auth();
  if (!session) redirect("/login");

  const playerId =
    session.user.playerId ??
    (isStaffRole(session.user.role)
      ? (await ensurePlayerProfile(session.user.id, session.user.role)).id
      : null);

  if (!playerId) redirect("/login");

  // Fire ALL independent queries at once instead of sequential fetches
  const [player, stats, series, recentMatches, upcomingMatches] =
    await Promise.all([
      prisma.player.findUniqueOrThrow({
        where: { id: playerId },
        include: { user: true, _count: { select: { badges: true } } },
      }),
      getPlayerCoreStats(playerId),
      getPointsSeries(playerId),
      prisma.match.findMany({
        where: {
          status: "COMPLETED",
          OR: [{ player1Id: playerId }, { player2Id: playerId }],
        },
        orderBy: { completedAt: "desc" },
        take: 4,
        include: matchInclude,
      }),
      prisma.match.findMany({
        where: {
          status: { in: ["SCHEDULED", "LIVE"] },
          OR: [{ player1Id: playerId }, { player2Id: playerId }],
        },
        orderBy: { scheduledAt: "asc" },
        take: 3,
        include: matchInclude,
      }),
    ]);

  // Rank depends on player.points — runs after the parallel batch
  const rank = await getRankPosition(player.points);

  const lvl = levelProgress(player.xp);

  return (
    <div className="space-y-7">
      {/* Greeting + trust badge */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl">
            {tr("Hey,")} {player.user.name.split(" ")[0]}
          </h1>
          <p className="mt-1.5 text-muted">
            {tr("Rank {rank} in the club with {points} points", {
              rank,
              points: player.points.toLocaleString(locale),
            })}
          </p>
        </div>
        {player.trustBadge ? (
          <Badge variant="emerald" className="px-3 py-1.5 text-sm">
            <ShieldCheck size={15} /> {tr("Trusted member")}
          </Badge>
        ) : (
          <Badge className="px-3 py-1.5 text-sm">
            <ShieldAlert size={15} /> {tr("Standard member")}
          </Badge>
        )}
      </div>

      {/* Upcoming */}
      {upcomingMatches.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl">
              {tr("Your upcoming matches")}
            </h2>
          </div>
          <div className="space-y-3">
            {upcomingMatches.map((m) => (
              <MatchRow key={m.id} match={m} perspectivePlayerId={playerId} />
            ))}
          </div>
        </section>
      )}

      <section className="felt-texture grid items-center overflow-hidden rounded-2xl text-white lg:grid-cols-[1fr_1.05fr]">
        <div className="p-6 sm:p-8">
          <h2 className="font-display text-2xl leading-tight sm:text-3xl">
            {tr("There's a great frame ahead of you.")}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-white/85">
            {tr(
              "Book your next session or check in when you arrive. We'll keep track of the progress.",
            )}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/reservations"
              className={buttonVariants({ variant: "gold", size: "lg" })}
            >
              {tr("Book a table")}
            </Link>
            <Link
              href="/checkin"
              className={buttonVariants({
                variant: "secondary",
                size: "lg",
                className:
                  "border-white/30 bg-black/20 text-white hover:bg-black/35",
              })}
            >
              <QrCode size={18} />
              {tr("Club check-in")}
            </Link>
          </div>
        </div>
        <TablePlan className="hidden w-full p-6 ps-0 lg:block" />
      </section>

      {/* Season so far, read as one line of a scorecard */}
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border lg:grid-cols-4">
        {[
          { label: tr("Matches played"), value: stats.played, href: "/matches" },
          {
            label: tr("Win rate"),
            value: stats.winRate,
            suffix: "%",
            href: "/matches",
          },
          {
            label: tr("Badges earned"),
            value: player._count.badges,
            href: "/achievements",
          },
          {
            label: tr("Reward points"),
            value: player.loyaltyPoints,
            href: "/loyalty",
          },
        ].map((s) => (
          <div
            key={s.label}
            className="relative flex flex-col-reverse justify-end bg-surface p-5 transition-colors hover:bg-surface-hover"
          >
            <dt className="mt-1 text-sm text-muted">
              <Link
                href={s.href}
                className="after:absolute after:inset-0 after:content-['']"
              >
                {s.label}
              </Link>
            </dt>
            <dd className="font-display text-3xl sm:text-4xl">
              <StatCounter value={s.value} suffix={s.suffix ?? ""} />
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Points graph */}
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader>
            <CardTitle>{tr("Points history")}</CardTitle>
            <span className="text-sm text-muted">{tr("last 90 days")}</span>
          </CardHeader>
          <PointsChart data={series} />
        </Card>

        {/* Level card */}
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle>
              {tr("Level")} {lvl.level}
            </CardTitle>
            <span className="text-sm text-muted">
              {player.xp.toLocaleString(locale)} {tr("XP")}
            </span>
          </CardHeader>
          <div className="flex flex-1 flex-col justify-center gap-3">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-2 border-gold/60 bg-felt">
              <span className="font-display text-5xl text-white">
                {lvl.level}
              </span>
            </div>
            <Progress value={lvl.pct} />
            <p className="text-center text-xs text-muted">
              {player.xp - lvl.currentLevelXp} /{" "}
              {lvl.nextLevelXp - lvl.currentLevelXp} {tr("XP to level")}{" "}
              {lvl.level + 1}
            </p>
            <p className="text-center text-xs text-faint">
              {tr(
                "Beat higher-level players for bonus XP and bigger point swings.",
              )}
            </p>
          </div>
        </Card>
      </div>

      {/* Recent matches */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl">
            {tr("Recent matches")}
          </h2>
          <Link
            href="/matches"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            {tr("All matches")} <ArrowRight size={15} />
          </Link>
        </div>
        <div className="space-y-3">
          {recentMatches.length === 0 && (
            <Card className="border-dashed py-10 text-center">
              <Swords size={28} className="mx-auto mb-3 text-emerald-bright" />
              <h3 className="font-display text-2xl">
                {tr("Your story starts with a frame.")}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                {tr(
                  "Your results will appear here after your first match. Book a table and ask the staff to set up a match.",
                )}
              </p>
              <Link
                href="/reservations"
                className={buttonVariants({
                  variant: "secondary",
                  className: "mt-5",
                })}
              >
                {tr("Plan your first session")}
              </Link>
            </Card>
          )}
          {recentMatches.map((m) => (
            <MatchRow key={m.id} match={m} perspectivePlayerId={playerId} />
          ))}
        </div>
      </section>
    </div>
  );
}
