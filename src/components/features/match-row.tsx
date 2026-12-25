import { getI18n } from "@/lib/i18n/server";
import { Avatar } from "@/components/ui/avatar";
import { LiveBadge, Badge } from "@/components/ui/badge";
import { cn, formatDateTime } from "@/lib/utils";
import type { Prisma } from "@prisma/client";
import type { matchInclude } from "@/lib/queries";

export type MatchWithRelations = Prisma.MatchGetPayload<{
  include: typeof matchInclude;
}>;

export async function MatchRow({
  match,
  perspectivePlayerId,
  action,
}: {
  match: MatchWithRelations;
  /** When set, shows a Won/Lost chip from this player's perspective. */
  perspectivePlayerId?: string;
  action?: React.ReactNode;
}) {
  const { tr, locale } = await getI18n();

  const isCompleted = match.status === "COMPLETED";
  const won = perspectivePlayerId && match.winnerId === perspectivePlayerId;

  const type = match.type.charAt(0) + match.type.slice(1).toLowerCase();
  // Once a match is decided, the winner stays bright and the loser recedes.
  const nameClass = (playerId: string) =>
    cn(
      "min-w-0 truncate text-sm font-semibold",
      isCompleted && match.winnerId !== playerId && "font-medium text-muted",
    );

  return (
    <div
      className={cn(
        "grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-3 rounded-xl border border-border bg-surface px-4 py-3 xl:items-center",
        action
          ? "xl:grid-cols-[minmax(0,1fr)_28rem]"
          : "xl:grid-cols-[minmax(0,1fr)_23rem]",
      )}
    >
      {/* Scoreboard strip: equal sides keep every score in one column */}
      <div className="grid grid-cols-[minmax(0,1fr)_4.5rem_minmax(0,1fr)] items-center gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar
            name={match.player1.user.name}
            src={match.player1.user.avatarUrl}
            size="sm"
            className="hidden sm:flex"
          />
          <span className={nameClass(match.player1Id)}>
            {match.player1.user.name}
          </span>
        </div>
        <div
          className={cn(
            "rounded-md py-1 text-center font-display text-lg",
            match.status === "SCHEDULED"
              ? "bg-surface-hover text-sm leading-7 text-muted"
              : "bg-felt text-white",
          )}
        >
          {match.status === "SCHEDULED"
            ? tr("vs")
            : `${match.score1} – ${match.score2}`}
        </div>
        <div className="flex min-w-0 items-center justify-end gap-2.5 text-end">
          <span className={nameClass(match.player2Id)}>
            {match.player2.user.name}
          </span>
          <Avatar
            name={match.player2.user.name}
            src={match.player2.user.avatarUrl}
            size="sm"
            className="hidden sm:flex"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3 xl:flex-nowrap xl:border-0 xl:pt-0">
        <div className="flex min-w-20 shrink-0 items-center">
          {match.status === "LIVE" && <LiveBadge />}
          {match.status === "SCHEDULED" && (
            <Badge variant="blue">{tr("Upcoming")}</Badge>
          )}
          {isCompleted && perspectivePlayerId && (
            <Badge variant={won ? "emerald" : "live"}>
              {won ? tr("Won") : tr("Lost")}
            </Badge>
          )}
          {isCompleted && !perspectivePlayerId && (
            <Badge>{tr("Completed")}</Badge>
          )}
        </div>
        <div className="min-w-0 flex-1 basis-44 text-xs text-muted">
          <p className="flex flex-wrap gap-x-2 text-sm text-foreground">
            <span>{tr(type)}</span>
            {match.round && (
              <span className="text-muted">{tr(match.round)}</span>
            )}
          </p>
          <p className="mt-0.5 flex flex-wrap gap-x-2">
            <span>{formatDateTime(match.scheduledAt, locale)}</span>
            {match.table && <span>{tr(match.table.name)}</span>}
          </p>
        </div>
        {action}
      </div>
    </div>
  );
}
