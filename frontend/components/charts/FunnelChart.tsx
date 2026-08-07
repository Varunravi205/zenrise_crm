"use client";

import { Funnel, FunnelChart as RechartsFunnelChart, LabelList, ResponsiveContainer, Tooltip } from "recharts";
import { LEAD_STATUS_LABEL } from "@/lib/utils";

const STAGE_ORDER = ["new", "contacted", "site_visit_scheduled", "quoted", "won"];
const COLORS = ["#FF8C00", "#F59E0B", "#38BDF8", "#818CF8", "#16A34A"];

export function FunnelChart({ data }: { data: Record<string, number> }) {
  const chartData = STAGE_ORDER.map((stage, i) => ({
    name: LEAD_STATUS_LABEL[stage],
    value: data[stage] ?? 0,
    fill: COLORS[i],
  }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <RechartsFunnelChart>
        <Tooltip />
        <Funnel dataKey="value" data={chartData} isAnimationActive>
          <LabelList position="right" dataKey="name" fill="#0F172A" stroke="none" />
        </Funnel>
      </RechartsFunnelChart>
    </ResponsiveContainer>
  );
}
