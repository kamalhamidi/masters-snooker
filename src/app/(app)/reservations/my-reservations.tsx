"use client";

import { useI18n } from "@/lib/i18n/provider";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";
import { useHydrated } from "@/lib/use-hydrated";
import type { ReservationStatus } from "@prisma/client";

type Item = {
  id: string;
  tableName: string;
  start: string;
  end: string;
  status: ReservationStatus;
};

const STATUS_VARIANT: Record<
  ReservationStatus,
  "default" | "emerald" | "live" | "blue"
> = {
  PENDING: "blue",
  CONFIRMED: "emerald",
  CANCELLED: "live",
  COMPLETED: "default",
};

export function MyReservations({ reservations }: { reservations: Item[] }) {
  const { tr, locale } = useI18n();

  const router = useRouter();
  const hydrated = useHydrated();

  async function cancel(id: string) {
    const res = await fetch("/api/reservations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "cancel" }),
    });
    if (!res.ok) {
      toast.error(tr("Could not cancel"));
      return;
    }
    toast.success(tr("Reservation cancelled"));
    router.refresh();
  }

  if (reservations.length === 0) return null;

  return (
    <section className="space-y-3">
      <h2 className="font-display text-2xl tracking-wide">
        {tr("My upcoming bookings")}
      </h2>
      {reservations.map((r) => (
        <Card key={r.id} className="flex flex-wrap items-center gap-3 py-4">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{r.tableName}</p>
            {/* Shown in the visitor's time zone, so wait for the browser */}
            <p className="min-h-5 text-sm text-muted">
              {hydrated && (
                <>
                  {formatDateTime(r.start, locale)} –{" "}
                  {new Date(r.end).toLocaleTimeString(locale, {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </>
              )}
            </p>
          </div>
          <Badge variant={STATUS_VARIANT[r.status]}>{tr(r.status)}</Badge>
          {(r.status === "PENDING" || r.status === "CONFIRMED") && (
            <Button variant="danger" size="sm" onClick={() => cancel(r.id)}>
              {tr("Cancel")}
            </Button>
          )}
        </Card>
      ))}
    </section>
  );
}
