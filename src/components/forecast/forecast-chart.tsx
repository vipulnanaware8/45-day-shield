"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDate } from "@/lib/domain/dates";
import type { ForecastPoint } from "@/lib/domain/forecast";
import { formatInr, formatInrCompact } from "@/lib/domain/money";

const TOOLTIP_STYLE = {
  background: "var(--surface-1)",
  border: "1px solid var(--grid)",
  borderRadius: 8,
  color: "var(--text-primary)",
  fontSize: 13,
};

const shortDate = (iso: string) => formatDate(iso).slice(0, 6);

/** Single-series line of the projected daily balance with a zero baseline. */
export function ForecastChart({ points }: { points: readonly ForecastPoint[] }) {
  return (
    <div className="viz-root viz-series-1 h-80" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          accessibilityLayer={false}
          data={points.map((p) => ({ ...p }))}
          margin={{ top: 12, right: 16, left: 8, bottom: 0 }}
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={shortDate}
            tickLine={false}
            axisLine={false}
            minTickGap={24}
            fontSize={12}
          />
          <YAxis tickFormatter={formatInrCompact} tickLine={false} axisLine={false} width={72} />
          <ReferenceLine y={0} strokeWidth={1.5} strokeDasharray="4 4" />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelFormatter={(label) => formatDate(String(label))}
            formatter={(v) => [formatInr(Number(v)), "Projected balance"]}
          />
          <Line
            type="stepAfter"
            dataKey="balance"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 5 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
