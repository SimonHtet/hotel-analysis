'use client'

import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts'
import { formatCurrency, formatNumber } from '@/lib/utils'
import { format, subDays } from 'date-fns'
import { Download, Calendar, TrendingUp, CreditCard, DollarSign } from 'lucide-react'

interface DailyReport {
  date:         string
  revenue:      number
  room:         number
  food:         number
  service:      number
  transactions: number
}

interface Summary {
  totalRevenue:      number
  totalTransactions: number
  avgDailyRevenue:   number
  days:              number
}

export default function ReportsPage() {
  const [from, setFrom] = useState(format(subDays(new Date(), 29), 'yyyy-MM-dd'))
  const [to,   setTo]   = useState(format(new Date(), 'yyyy-MM-dd'))
  const [daily,   setDaily]   = useState<DailyReport[]>([])
  const [summary, setSummary] = useState<Summary | null>(null)
  const [loading, setLoading] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const res = await fetch(`/api/reports?from=${from}&to=${to}`)
      if (res.ok) {
        const json = await res.json()
        setDaily(json.daily)
        setSummary(json.summary)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  function downloadCSV() {
    const header = 'Date,Total Revenue,Room Revenue,F&B Revenue,Service Revenue,Transactions\n'
    const rows   = daily.map(d =>
      `${d.date},${d.revenue},${d.room},${d.food},${d.service},${d.transactions}`
    ).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a'); a.href = url; a.download = `report-${from}-${to}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  // Shorten date labels for chart
  const chartData = daily.map(d => ({ ...d, label: format(new Date(d.date), 'MMM d') }))

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
          <p className="text-sm text-gray-400 mt-0.5">Revenue breakdown by day and category</p>
        </div>
        <button
          onClick={downloadCSV}
          disabled={daily.length === 0}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition disabled:opacity-40"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* Date filter */}
      <div className="flex items-center gap-3 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
        <Calendar className="w-4 h-4 text-gray-400" />
        <label className="text-sm font-medium text-gray-600">From</label>
        <input type="date" value={from} onChange={e => setFrom(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-brand-500" />
        <label className="text-sm font-medium text-gray-600">To</label>
        <input type="date" value={to} onChange={e => setTo(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-brand-500" />
        <button onClick={load} disabled={loading}
          className="ml-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition">
          {loading ? 'Loading…' : 'Apply'}
        </button>
      </div>

      {/* Summary cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide">Total Revenue</p>
              <p className="text-xl font-bold text-gray-900">{formatCurrency(summary.totalRevenue)}</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide">Avg Daily Revenue</p>
              <p className="text-xl font-bold text-gray-900">{formatCurrency(summary.avgDailyRevenue)}</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center text-violet-600">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide">Total Transactions</p>
              <p className="text-xl font-bold text-gray-900">{formatNumber(summary.totalTransactions)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Stacked bar chart */}
      {daily.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h3 className="text-base font-semibold text-gray-800 mb-1">Daily Revenue Breakdown</h3>
          <p className="text-sm text-gray-400 mb-5">Stacked by revenue type</p>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barSize={16}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} interval={2} />
              <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false}
                tickFormatter={(v) => `$${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} />
              <Tooltip
                formatter={(v: number, n: string) => [formatCurrency(v), n.charAt(0).toUpperCase() + n.slice(1)]}
                contentStyle={{ borderRadius: 12, fontSize: 13 }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '16px' }}
                formatter={(v) => v.charAt(0).toUpperCase() + v.slice(1)} />
              <Bar dataKey="room"    stackId="a" fill="#3b6bff" radius={[0,0,0,0]} />
              <Bar dataKey="food"    stackId="a" fill="#10b981" radius={[0,0,0,0]} />
              <Bar dataKey="service" stackId="a" fill="#f59e0b" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Data table */}
      {daily.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h3 className="text-base font-semibold text-gray-800">Daily Detail</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                <tr>
                  <th className="px-6 py-3 text-left">Date</th>
                  <th className="px-6 py-3 text-right">Total</th>
                  <th className="px-6 py-3 text-right">Room</th>
                  <th className="px-6 py-3 text-right">F&B</th>
                  <th className="px-6 py-3 text-right">Service</th>
                  <th className="px-6 py-3 text-right">Txns</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {[...daily].reverse().map(d => (
                  <tr key={d.date} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-3 font-medium text-gray-700">{format(new Date(d.date), 'EEE, MMM d')}</td>
                    <td className="px-6 py-3 text-right font-semibold text-gray-900">{formatCurrency(d.revenue)}</td>
                    <td className="px-6 py-3 text-right text-gray-500">{formatCurrency(d.room)}</td>
                    <td className="px-6 py-3 text-right text-gray-500">{formatCurrency(d.food)}</td>
                    <td className="px-6 py-3 text-right text-gray-500">{formatCurrency(d.service)}</td>
                    <td className="px-6 py-3 text-right text-gray-500">{d.transactions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {loading && (
        <div className="text-center py-12 text-gray-400 text-sm">Loading report data…</div>
      )}
    </div>
  )
}
