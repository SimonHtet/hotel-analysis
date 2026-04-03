'use client'

import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { formatCurrency } from '@/lib/utils'

interface TrendPoint {
  date:         string
  revenue:      number
  transactions: number
}

interface TrendChartProps {
  data: TrendPoint[]
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-lg p-3 text-sm">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }} className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full" style={{ background: p.color }} />
          {p.name === 'revenue' ? formatCurrency(p.value) : `${p.value} txns`}
        </p>
      ))}
    </div>
  )
}

export function TrendChart({ data }: TrendChartProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-base font-semibold text-gray-800">7-Day Revenue Trend</h3>
          <p className="text-sm text-gray-400 mt-0.5">Daily revenue and transaction volume</p>
        </div>
        <span className="text-xs font-medium bg-brand-50 text-brand-600 px-3 py-1 rounded-full">Last 7 days</span>
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#3b6bff" stopOpacity={0.15} />
              <stop offset="95%" stopColor="#3b6bff" stopOpacity={0}    />
            </linearGradient>
            <linearGradient id="txGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#10b981" stopOpacity={0.15} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0}    />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
          <YAxis yAxisId="left"  tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false}
            tickFormatter={(v) => `$${v >= 1000 ? `${(v/1000).toFixed(1)}k` : v}`} />
          <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ fontSize: '12px', paddingTop: '16px' }}
            formatter={(v) => v === 'revenue' ? 'Revenue' : 'Transactions'}
          />
          <Area yAxisId="left"  type="monotone" dataKey="revenue"
            stroke="#3b6bff" strokeWidth={2.5} fill="url(#revGrad)" dot={{ r: 4, fill: '#3b6bff', strokeWidth: 0 }} />
          <Area yAxisId="right" type="monotone" dataKey="transactions"
            stroke="#10b981" strokeWidth={2} fill="url(#txGrad)" dot={{ r: 3, fill: '#10b981', strokeWidth: 0 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
