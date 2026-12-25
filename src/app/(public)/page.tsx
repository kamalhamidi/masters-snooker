import { getI18n } from "@/lib/i18n/server";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getClubSettings } from "@/lib/club";
import { unstable_cache } from "next/cache";
import Image from "next/image";
import { formatCents, formatDate } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge, LiveBadge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { RankBall } from "@/components/ui/rank-ball";
import { StatCounter } from "@/components/ui/stat-counter";
import { TablePlan } from "@/components/features/table-plan";

export const revalidate = 60;

const getLandingData = unstable_cache(
  async () => {
    try {
      const [tournaments, topPlayers, stats] = await Promise.all([
        prisma.tournament.findMany({
          where: { status: { in: ["REGISTRATION", "IN_PROGRESS"] } },
          orderBy: { startDate: "asc" },
          take: 3,
          include: { _count: { select: { entries: true } } },
        }),
        prisma.player.findMany({
          orderBy: { points: "desc" },
          take: 10,
          include: {
            user: { select: { name: true, avatarUrl: true } },
            _count: { select: { matchesWon: true } },
          },
        }),
        Promise.all([
          prisma.player.count(),
          prisma.match.count({ where: { status: "COMPLETED" } }),
          prisma.tournament.count(),
          prisma.table.count(),
        ]),
      ]);
      return { tournaments, topPlayers, stats };
    } catch (error) {
      console.error("[LandingPage] Database query error:", error);
      return {
        tournaments: [],
        topPlayers: [],
        stats: [0, 0, 0, 0] as [number, number, number, number],
      };
    }
  },
  ["landing-page-data"],
  { revalidate: 60, tags: ["landing"] }
);

export default async function LandingPage() {
  const { tr, locale } = await getI18n();

  const [settings, { tournaments, topPlayers, stats }] = await Promise.all([
    getClubSettings(),
    getLandingData(),
  ]);

  const [playerCount, matchCount, tournamentCount, tableCount] = stats;
  const featured = tournaments[0];
  return (
    <>
      <section className="relative isolate overflow-hidden bg-[#0d0907] text-white">
        <Image
          src="/masters_background.png"
          alt={tr("Snooker tables beneath warm pendant lights at the club")}
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover object-[64%_100%] sm:object-[60%_70%] rtl:-scale-x-100"
        />
        {/* Shade only the side the words sit on, so the table stays lit */}
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-b from-[#0d0907]/95 via-[#0d0907]/65 to-transparent sm:bg-gradient-to-r sm:via-[#0d0907]/60 sm:via-40% sm:to-75% rtl:sm:bg-gradient-to-l"
        />
        <div className="mx-auto flex min-h-[38rem] max-w-7xl flex-col px-4 pb-14 pt-12 sm:min-h-[36rem] sm:justify-center sm:px-6 sm:py-20 lg:min-h-[min(44rem,calc(100dvh-11rem))]">
          <h1 className="max-w-[11ch] font-display text-[clamp(2.75rem,6.4vw,5.5rem)] leading-[0.98]">
            {tr("Your next great frame starts here.")}
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-white/80 sm:mt-7 sm:text-lg">
            {tr(
              "Find your table. Meet your competition. Make your mark. Welcome to Master's Snooker.",
            )}
          </p>
          <div className="mt-7 flex flex-wrap gap-3 sm:mt-9">
            <Link
              href="/reservations"
              className={buttonVariants({ variant: "gold", size: "lg" })}
            >
              {tr("Book a table")}
            </Link>
            <Link
              href="/#about"
              className={buttonVariants({
                variant: "secondary",
                size: "lg",
                className:
                  "border-white/30 bg-black/30 text-white hover:bg-black/50",
              })}
            >
              {tr("Explore the club")}
            </Link>
          </div>
        </div>
      </section>

      {/* What is on right now */}
      <section
        aria-label={tr("On the club calendar")}
        className="border-b border-border bg-elevated"
      >
        <div className="mx-auto flex max-w-7xl flex-col divide-y divide-border px-4 sm:px-6 lg:flex-row lg:divide-x lg:divide-y-0">
          {settings.isLive && (
            <Link
              href="/live"
              className="group flex min-h-16 items-center gap-3 py-4 text-sm lg:max-w-sm lg:pe-8"
            >
              <LiveBadge className="shrink-0" />
              <span className="min-w-0 font-medium group-hover:underline group-hover:underline-offset-4">
                {settings.streamTitle ?? tr("Watch the action")}
              </span>
            </Link>
          )}
          <div
            className={`flex flex-1 flex-wrap items-center gap-x-8 gap-y-3 py-4 ${settings.isLive ? "lg:ps-8" : ""}`}
          >
            <div className="min-w-0 basis-full sm:flex-1 sm:basis-56">
              <p className="font-display text-lg leading-snug">
                {featured?.name ?? tr("A table. A cue. Your moment.")}
              </p>
              <p className="mt-0.5 text-sm text-muted">
                {featured
                  ? formatDate(featured.startDate, locale)
                  : tr(
                      "Plan your next visit with hourly table availability and simple online reservations.",
                    )}
              </p>
            </div>
            {featured && (
              <dl className="flex gap-8 text-sm">
                <div>
                  <dt className="text-xs text-muted">{tr("Prize pool")}</dt>
                  <dd className="font-display text-lg text-gold">
                    {formatCents(featured.prizePool, locale)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">
                    {tr("Players registered")}
                  </dt>
                  <dd className="font-display text-lg">
                    {featured._count.entries}
                    <span className="text-faint">/{featured.maxPlayers}</span>
                  </dd>
                </div>
              </dl>
            )}
            <Link
              href={featured ? `/tournaments/${featured.slug}` : "/reservations"}
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              {featured ? tr("View tournament") : tr("Find your table")}
            </Link>
          </div>
        </div>
      </section>

      <section
        id="about"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24"
      >
        <h2 className="max-w-3xl font-display text-3xl leading-tight sm:text-5xl sm:leading-[1.05]">
          {tr("Your club. Your next level.")}
        </h2>
        <p className="mt-4 max-w-lg leading-relaxed text-muted">
          {tr(
            "From your first friendly frame to the final black. Everything you need to enjoy the game, in one place.",
          )}
        </p>

        <div className="mt-10 grid gap-x-12 gap-y-8 lg:mt-14 lg:grid-cols-[1.55fr_1fr]">
          <Link
            href="/reservations"
            className="group felt-texture flex min-w-0 flex-col overflow-hidden rounded-2xl text-white"
          >
            <TablePlan className="w-full p-3 pb-0 sm:p-5 sm:pb-0" />
            <div className="flex flex-wrap items-end justify-between gap-5 p-5 sm:p-7">
              <div className="max-w-sm">
                <h3 className="font-display text-2xl">
                  {tr("Make it a table for you.")}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-white/80">
                  {tr(
                    "Choose your table, find a time that fits, and get your next session on the calendar.",
                  )}
                </p>
              </div>
              <span className={buttonVariants({ variant: "gold" })}>
                {tr("Find a table")}
              </span>
            </div>
          </Link>

          <div className="flex flex-col divide-y divide-border">
            {[
              {
                title: tr("A little friendly rivalry."),
                description: tr(
                  "Play ranked matches, track your progress, and see how you measure up against the club.",
                ),
                action: tr("Explore the rankings"),
                href: "/leaderboard",
              },
              {
                title: tr("Every visit counts."),
                description: tr(
                  "Check in, play your frames, and turn your time at the club into achievements and rewards.",
                ),
                action: tr("Discover rewards"),
                href: "/loyalty",
              },
            ].map((item) => (
              <div key={item.href} className="py-6 first:pt-0">
                <h3 className="font-display text-2xl">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {item.description}
                </p>
                <Link
                  href={item.href}
                  className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-emerald-bright underline-offset-4 hover:underline"
                >
                  {item.action}
                </Link>
              </div>
            ))}
            <dl
              aria-label={tr("The club in numbers")}
              className="mt-auto grid grid-cols-2 gap-x-6 gap-y-5 pt-6"
            >
              {[
                { label: tr("Club players"), value: playerCount },
                { label: tr("Frames of competition"), value: matchCount },
                { label: tr("Tournaments"), value: tournamentCount },
                { label: tr("Tables to play"), value: tableCount },
              ].map((stat) => (
                <div key={stat.label} className="flex flex-col-reverse">
                  <dt className="text-xs text-muted">{stat.label}</dt>
                  <dd className="font-display text-3xl">
                    <StatCounter value={stat.value} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section id="tournaments" className="border-y border-border bg-elevated">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3 sm:mb-8">
            <h2 className="font-display text-3xl leading-tight sm:text-5xl">
              {tr("Big nights. Great matches.")}
            </h2>
            <Link
              href="/tournaments"
              className="flex min-h-11 items-center gap-2 text-sm font-semibold text-emerald-bright underline-offset-4 hover:underline"
            >
              {tr("All tournaments")} <ArrowRight size={16} />
            </Link>
          </div>
          {tournaments.length > 0 ? (
            <ul className="divide-y divide-border border-y border-border">
              {tournaments.map((t) => {
                const start = new Date(t.startDate);
                return (
                  <li key={t.id}>
                    <Link
                      href={`/tournaments/${t.slug}`}
                      className="group grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-4 gap-y-4 py-6 sm:gap-x-8 lg:grid-cols-[5rem_minmax(0,1fr)_auto] lg:items-center"
                    >
                      <time
                        dateTime={start.toISOString()}
                        className="flex flex-col"
                      >
                        <span className="font-display text-4xl leading-none lg:text-5xl">
                          {start.toLocaleDateString(locale, { day: "numeric" })}
                        </span>
                        <span className="mt-1 text-sm text-muted">
                          {start.toLocaleDateString(locale, { month: "short" })}
                        </span>
                      </time>
                      <div className="min-w-0">
                        <h3 className="font-display text-xl underline-offset-4 group-hover:underline sm:text-2xl">
                          {t.name}
                        </h3>
                        <p className="mt-1 line-clamp-2 max-w-xl text-sm leading-relaxed text-muted">
                          {t.description}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Badge
                            variant={
                              t.status === "IN_PROGRESS" ? "live" : "emerald"
                            }
                          >
                            {t.status === "IN_PROGRESS"
                              ? tr("In progress")
                              : tr("Registration open")}
                          </Badge>
                          {t.isChampionship && (
                            <Badge variant="gold">{tr("Championship")}</Badge>
                          )}
                        </div>
                      </div>
                      <dl className="col-start-2 flex gap-8 lg:col-start-3">
                        {[
                          {
                            label: tr("Prize pool"),
                            value: formatCents(t.prizePool, locale),
                            gold: true,
                          },
                          {
                            label: tr("Entry fee"),
                            value: formatCents(t.entryFee, locale),
                          },
                          {
                            label: tr("Players"),
                            value: `${t._count.entries}/${t.maxPlayers}`,
                          },
                        ].map((d) => (
                          <div key={d.label} className="lg:min-w-20">
                            <dt className="text-xs text-muted">{d.label}</dt>
                            <dd
                              className={`mt-0.5 font-display text-xl ${d.gold ? "text-gold" : ""}`}
                            >
                              {d.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="rounded-xl border border-dashed border-border-strong p-6 sm:p-10">
              <h3 className="font-display text-2xl">
                {tr("The next challenge is on its way.")}
              </h3>
              <p className="mt-2 text-sm text-muted">
                {tr(
                  "Check back for upcoming tournaments. Your next frame doesn't have to wait.",
                )}
              </p>
              <Link
                href="/reservations"
                className={buttonVariants({
                  variant: "secondary",
                  className: "mt-5",
                })}
              >
                {tr("Book a table")}
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[.8fr_1.2fr] lg:gap-16">
        <div>
          <h2 className="font-display text-3xl leading-tight sm:text-5xl sm:leading-[1.05]">
            {tr("The ones to catch")}
          </h2>
          <p className="mt-4 max-w-sm leading-relaxed text-muted">
            {tr(
              "Every ranked match tells a story. These are the players setting the pace. Where will you make your mark?",
            )}
          </p>
          <Link
            href="/leaderboard"
            className={buttonVariants({
              variant: "secondary",
              className: "mt-6",
            })}
          >
            {tr("View full leaderboard")}
          </Link>
        </div>
        <Card className="overflow-hidden p-0">
          <div className="flex items-center justify-between border-b border-border px-4 py-3 text-xs text-muted sm:px-6">
            <span>{tr("Club standings")}</span>
            <span>{tr("Rating points")}</span>
          </div>
          <ol>
            {topPlayers.slice(0, 7).map((p, i) => (
              <li
                key={p.id}
                className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-0 sm:gap-4 sm:px-6"
              >
                <RankBall rank={i + 1} />
                <Avatar name={p.user.name} src={p.user.avatarUrl} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {p.user.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {tr("{wins} wins, level {level}", {
                      wins: p._count.matchesWon,
                      level: p.level,
                    })}
                  </p>
                </div>
                <span className="shrink-0 font-display text-lg">
                  {p.points.toLocaleString(locale)}
                </span>
              </li>
            ))}
          </ol>
          {topPlayers.length === 0 && (
            <p className="p-6 text-center text-sm text-muted sm:p-8">
              {tr(
                "A fresh leaderboard. Join the club and play your first ranked match.",
              )}
            </p>
          )}
        </Card>
      </section>

      <section className="felt-texture text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-14 sm:px-6 sm:py-20 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="font-display text-3xl leading-tight sm:text-5xl sm:leading-[1.05]">
              {tr("Good games. Great company.")}
            </h2>
            <p className="mt-4 max-w-lg leading-relaxed text-white/85">
              {tr(
                "Your next chapter starts with a player profile. Join the club to book tables, enter tournaments, and make every frame count.",
              )}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              href="/register"
              className={buttonVariants({ variant: "gold", size: "lg" })}
            >
              {tr("Become a member")}
            </Link>
            <p className="text-sm text-white/85">
              {tr("Already part of the club?")}{" "}
              <Link
                href="/login"
                className="font-semibold text-white underline underline-offset-4"
              >
                {tr("Log in")}
              </Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
