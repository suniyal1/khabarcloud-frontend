"use client";

import * as React from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// Chart wrappers with one palette and accessible summaries. Colours never carry meaning alone: every series has a legend label.
export const chartColors = ["#E11D48", "#1E293B", "#F59E0B", "#0F766E", "#2563EB", "#7C3AED"];

const axis = { stroke: "var(--kc-muted)", fontSize: 12, tickLine: false, axisLine: false } as const;
const tooltipStyle = { background: "var(--kc-surface)", border: "1px solid var(--kc-line)", borderRadius: 8, fontSize: 12, color: "var(--kc-fg)" };
const fmt = (v: number) => new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(v);

export interface Series { key: string; label: string; color?: string }

function Frame({ height, summary, children }: { height: number; summary: string; children: React.ReactElement }) {
  return (
    <figure className="w-full" style={{ height }}>
      <figcaption className="sr-only">{summary}</figcaption>
      <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
    </figure>
  );
}

export function TrendChart({ data, x, series, height = 260, summary, type = "area" }: { data: Record<string, string | number>[]; x: string; series: Series[]; height?: number; summary: string; type?: "area" | "line" }) {
  const Chart = type === "area" ? AreaChart : LineChart;
  return (
    <Frame height={height} summary={summary}>
      <Chart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid stroke="var(--kc-line)" vertical={false} />
        <XAxis dataKey={x} {...axis} minTickGap={24} />
        <YAxis {...axis} tickFormatter={fmt} width={48} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v) => new Intl.NumberFormat("en-IN").format(Number(v))} />
        {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {series.map((s, i) => type === "area"
          ? <Area key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color ?? chartColors[i]} fill={s.color ?? chartColors[i]} fillOpacity={0.12} strokeWidth={2} dot={false} />
          : <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color ?? chartColors[i]} strokeWidth={2} dot={false} />)}
      </Chart>
    </Frame>
  );
}

export function BarsChart({ data, x, series, height = 260, summary, horizontal }: { data: Record<string, string | number>[]; x: string; series: Series[]; height?: number; summary: string; horizontal?: boolean }) {
  return (
    <Frame height={height} summary={summary}>
      <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 8, right: 8, left: horizontal ? 8 : -12, bottom: 0 }}>
        <CartesianGrid stroke="var(--kc-line)" vertical={!!horizontal} horizontal={!horizontal} />
        {horizontal ? <><XAxis type="number" {...axis} tickFormatter={fmt} /><YAxis type="category" dataKey={x} {...axis} width={120} /></> : <><XAxis dataKey={x} {...axis} /><YAxis {...axis} tickFormatter={fmt} width={48} /></>}
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--kc-surface-2)" }} />
        {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {series.map((s, i) => <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color ?? chartColors[i]} radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]} maxBarSize={36} />)}
      </BarChart>
    </Frame>
  );
}

export function DonutChart({ data, height = 220, summary }: { data: { name: string; value: number }[]; height?: number; summary: string }) {
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <Frame height={height} summary={summary}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="88%" paddingAngle={2} stroke="none">
            {data.map((d, i) => <Cell key={d.name} fill={chartColors[i % chartColors.length]} />)}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} formatter={(v) => `${v}%`} />
        </PieChart>
      </Frame>
      <ul className="w-full space-y-1.5 text-sm sm:w-56">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: chartColors[i % chartColors.length] }} aria-hidden />{d.name}</span>
            <span className="font-medium tabular-nums">{d.value}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
