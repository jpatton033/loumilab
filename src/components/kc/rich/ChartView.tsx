import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis,
} from "recharts";
import { CHART_COLORS, type ChartSpec } from "@/lib/kc/richDoc";

/** Recharts renderer for a validated ChartSpec. Loaded lazily so articles without charts never download it. */
const ChartView = ({ spec, light = true }: { spec: ChartSpec; light?: boolean }) => {
  const ink = light ? "#3d3a35" : "#E8E1D3";
  const grid = light ? "#e5e1d8" : "#333";
  const palette = light ? ["#2b2a28", "#B08D57", "#6F8F86", "#8C5A5A", "#5E6B85", "#9a958c"] : CHART_COLORS;
  const series = spec.columns.slice(1);
  const data = spec.rows.map((r) => Object.fromEntries(spec.columns.map((c, i) => [c, r[i]])));
  const cat = spec.columns[0];
  const fmt = (v: number) => (spec.unit ? `${v.toLocaleString()}${spec.unit === "%" ? "%" : ` ${spec.unit}`}` : v.toLocaleString());
  const axis = { stroke: ink, fontSize: 12, tick: { fill: ink } };
  const common = (
    <>
      <CartesianGrid stroke={grid} vertical={false} />
      <Tooltip formatter={(v: number) => fmt(v)} />
      {spec.legend !== false && series.length > 1 && <Legend wrapperStyle={{ fontSize: 12, color: ink }} />}
    </>
  );
  const height = spec.type === "hbar" ? Math.max(260, data.length * 36 + 60) : 320;

  let chart: JSX.Element;
  switch (spec.type) {
    case "pie":
    case "doughnut":
      chart = (
        <PieChart>
          <Tooltip formatter={(v: number) => fmt(v)} />
          {spec.legend !== false && <Legend wrapperStyle={{ fontSize: 12, color: ink }} />}
          <Pie data={data} dataKey={series[0]} nameKey={cat} innerRadius={spec.type === "doughnut" ? "55%" : 0} outerRadius="80%" stroke="none">
            {data.map((_, i) => <Cell key={i} fill={palette[i % palette.length]} />)}
          </Pie>
        </PieChart>
      );
      break;
    case "line":
      chart = (
        <LineChart data={data}>
          {common}
          <XAxis dataKey={cat} {...axis} label={spec.xLabel ? { value: spec.xLabel, position: "insideBottom", offset: -4, fill: ink, fontSize: 12 } : undefined} />
          <YAxis {...axis} tickFormatter={fmt} label={spec.yLabel ? { value: spec.yLabel, angle: -90, position: "insideLeft", fill: ink, fontSize: 12 } : undefined} />
          {series.map((s, i) => <Line key={s} type="monotone" dataKey={s} stroke={palette[i % palette.length]} strokeWidth={2} dot={false} connectNulls />)}
        </LineChart>
      );
      break;
    case "area":
      chart = (
        <AreaChart data={data}>
          {common}
          <XAxis dataKey={cat} {...axis} />
          <YAxis {...axis} tickFormatter={fmt} />
          {series.map((s, i) => <Area key={s} type="monotone" dataKey={s} stroke={palette[i % palette.length]} fill={palette[i % palette.length]} fillOpacity={0.2} />)}
        </AreaChart>
      );
      break;
    case "scatter":
      chart = (
        <ScatterChart>
          {common}
          <XAxis type="number" dataKey={cat} name={spec.xLabel || cat} {...axis} />
          <YAxis type="number" dataKey={series[0]} name={spec.yLabel || series[0]} {...axis} tickFormatter={fmt} />
          <Scatter data={data} fill={palette[0]} />
        </ScatterChart>
      );
      break;
    default: {
      const horizontal = spec.type === "hbar";
      chart = (
        <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"}>
          {common}
          {horizontal ? (
            <>
              <XAxis type="number" {...axis} tickFormatter={fmt} />
              <YAxis type="category" dataKey={cat} width={120} {...axis} />
            </>
          ) : (
            <>
              <XAxis dataKey={cat} {...axis} />
              <YAxis {...axis} tickFormatter={fmt} />
            </>
          )}
          {series.map((s, i) => (
            <Bar key={s} dataKey={s} stackId={spec.type === "stacked" ? "a" : undefined} fill={palette[i % palette.length]} radius={spec.type === "stacked" ? 0 : 3} />
          ))}
        </BarChart>
      );
    }
  }
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">{chart}</ResponsiveContainer>
    </div>
  );
};

export default ChartView;
