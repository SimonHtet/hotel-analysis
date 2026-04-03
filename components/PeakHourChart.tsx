'use client'

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from 'recharts'
import { formatCurrency } from '@/lib/utils'

interface HourPoint {
  hour:         number
  label:        string
  revenue:      number
  transactions: number
}

interface PeakHourChartProps {
  data: HourPoint[]
}

const PEAK_THRESHOLD = 0.7 // top 30% = peak (highlighted)

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-lg p-3 text-sm">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      <p className="text-brand-600">{formatCurrency(payload[0].value)}</p>
      <p className="text-gray-500">{payload[1]?.value ?? 0} transactions</p>
    </div>
  )
}

export function PeakHourChart({ data }: PeakHourChartProps) {
  const maxRevenue = Math.max(...data.map(d => d.revenue), 1)

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-base font-semibold text-gray-800">Peak Hour Analysis</h3>
          <p className="text-sm text-gray-400 mt-0.5">Revenue & transactions by hour (7-day avg)</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <span className="inline-block w-3 h-3 rounded-sm bg-brand-500" /> Normal
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block w-3 h-3 rounded-sm bg-amber-400" /> Peak
          </span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barSize={18}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} interval={1} />
          <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false}
            tickFormatter={(v) => `$${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
          <Bar dataKey="revenue" radius={[4, 4, 0, 0]}>
            {data.map((d, i) => (
              <Cell
                key={i}
                fill={d.revenue / maxRevenue >= PEAK_THRESHOLD ? '#f59e0b' : '#3b6bff'}
                fillOpacity={0.85}
              />
            ))}
          </Bar>
          <Bar dataKey="transactions" radius={[4, 4, 0, 0]} fill="#e0eaff" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
