"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { titleCase } from "@/lib/utils";

const STAGE_ORDER = ["feasibility", "subsidy", "roof_work", "material", "installation", "testing", "handover"];

type StageCounts = { pending: number; in_progress: number; completed: number };

export function StageChart({ data }: { data: Record<string, StageCounts> }) {
  const chartData = STAGE_ORDER.map((stage) => ({
    name: titleCase(stage),
    pending: data[stage]?.pending ?? 0,
    in_progress: data[stage]?.in_progress ?? 0,
    completed: data[stage]?.completed ?? 0,
  }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={50} />
        <YAxis allowDecimals={false} />
        <Tooltip />
        <Legend />
        <Bar dataKey="pending" stackId="a" fill="#CBD5E1" name="Pending" />
        <Bar dataKey="in_progress" stackId="a" fill="#F59E0B" name="In Progress" />
        <Bar dataKey="completed" stackId="a" fill="#16A34A" name="Completed" />
      </BarChart>
    </ResponsiveContainer>
  );
}
