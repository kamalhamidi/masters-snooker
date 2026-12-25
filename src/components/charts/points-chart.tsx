"use client";

import { useI18n } from "@/lib/i18n/provider";
import { useHydrated } from "@/lib/use-hydrated";

import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function PointsChart({
  data,
}: {
  data: { date: string; points: number }[];
}) {
  const { tr, locale } = useI18n();
  const mounted = useHydrated();

  if (!mounted) {
    return <div className="h-56 w-full animate-pulse rounded-xl bg-surface/50" />;
  }

  if (data.length < 2) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-faint">
        {tr("Play ranked matches to build your points history.")}
      </div>
    );
  }

  return (
    <div className="h-56 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 0, left: -14 }}
        >
          <defs>
            <linearGradient id="pointsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--emerald)" stopOpacity={0.28} />
              <stop offset="100%" stopColor="var(--emerald)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="date"
            tick={{ fill: "var(--text-faint)", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            minTickGap={40}
            tickFormatter={(d: string) =>
              new Date(d).toLocaleDateString(locale, {
                month: "short",
                day: "numeric",
              })
            }
          />
          <YAxis
            domain={["dataMin - 20", "dataMax + 20"]}
            tick={{ fill: "var(--text-faint)", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 12,
              color: "var(--text)",
              fontSize: 13,
            }}
            labelFormatter={(d) =>
              new Date(d as string).toLocaleDateString(locale, {
                month: "long",
                day: "numeric",
              })
            }
          />
          <Area
            type="monotone"
            dataKey="points"
            name={tr("Points")}
            stroke="var(--emerald-bright)"
            strokeWidth={2}
            fill="url(#pointsFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
