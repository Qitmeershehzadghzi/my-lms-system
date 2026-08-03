/**
 * Charts — small recharts wrappers so pages stay declarative and chart
 * styling stays consistent. Each takes data + a `series` config.
 */
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart as RCBarChart,
  Bar,
  LineChart as RCLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

const tooltipStyle = {
  background: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: 8,
  fontSize: 12,
};

/** Donut chart — data = [{ name, value }], colors = per-slice hex/var. */
export function DonutChart({ data, colors, centerLabel, height = 260 }) {
  return (
    <div className="relative" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="58%"
            outerRadius="85%"
            paddingAngle={3}
            strokeWidth={0}
          >
            {(data ?? []).map((d, i) => (
              <Cell key={d.name ?? i} fill={(colors ?? [])[i % (colors?.length ?? 1)]} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
          <Legend iconType="circle" iconSize={8} />
        </PieChart>
      </ResponsiveContainer>
      {centerLabel && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-semibold">{centerLabel.value}</span>
          <span className="text-xs text-muted-foreground">{centerLabel.label}</span>
        </div>
      )}
    </div>
  );
}

/** Bar chart — series = [{ key, name, color, stackId? }]. */
export function BarChart({ data, series, xKey = "name", height = 280 }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RCBarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey={xKey}
            stroke="var(--muted-foreground)"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="var(--muted-foreground)"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            cursor={{ fill: "color-mix(in oklab, var(--muted) 40%, transparent)" }}
          />
          <Legend iconType="circle" iconSize={8} />
          {series.map((s) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.name}
              fill={s.color}
              stackId={s.stackId}
              radius={s.stackId ? (s.isTop ? [6, 6, 0, 0] : 0) : [6, 6, 0, 0]}
              maxBarSize={42}
            />
          ))}
        </RCBarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Line chart — series = [{ key, name, color }]. */
export function LineChart({ data, series, xKey = "name", height = 280 }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RCLineChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey={xKey}
            stroke="var(--muted-foreground)"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend iconType="circle" iconSize={8} />
          {series.map((s) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.name}
              stroke={s.color}
              strokeWidth={2.5}
              dot={{ r: 3, fill: s.color, strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
          ))}
        </RCLineChart>
      </ResponsiveContainer>
    </div>
  );
}
