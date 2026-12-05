import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export interface SignalHistoryPoint {
  time: string;
  timestamp: string;
  intensity: number;
  shielding: number;
}

interface SignalHistoryAreaChartProps {
  data: SignalHistoryPoint[];
}

export default function SignalHistoryAreaChart({ data }: SignalHistoryAreaChartProps) {
  return (
    <div className="w-full h-[240px] bg-slate-950/60 rounded-xl border border-slate-850/60 p-2 relative">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 15, right: 10, left: -25, bottom: 5 }}>
          <defs>
            <linearGradient id="intensityGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f87171" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="shieldGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
          <XAxis
            dataKey="time"
            stroke="#475569"
            fontSize={9}
            tickLine={false}
            axisLine={{ stroke: '#1e293b' }}
          />
          <YAxis
            stroke="#475569"
            fontSize={9}
            tickLine={false}
            axisLine={false}
            domain={[0, 100]}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0f172a',
              borderColor: '#1e293b',
              borderRadius: '12px',
              padding: '10px',
            }}
            labelStyle={{
              color: '#94a3b8',
              fontWeight: 'bold',
              fontSize: '10px',
              fontFamily: 'monospace',
            }}
            itemStyle={{ fontSize: '10px', padding: '2px 0' }}
          />
          <Legend
            verticalAlign="top"
            height={32}
            iconType="circle"
            iconSize={6}
            wrapperStyle={{ fontSize: '10px', fontFamily: 'monospace', color: '#94a3b8' }}
          />
          <Area
            type="monotone"
            dataKey="intensity"
            name="Device Scanning Intensity"
            stroke="#f87171"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#intensityGrad)"
            activeDot={{ r: 4 }}
          />
          <Area
            type="monotone"
            dataKey="shielding"
            name="Shield Effectiveness %"
            stroke="#10b981"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#shieldGrad)"
            activeDot={{ r: 4 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
