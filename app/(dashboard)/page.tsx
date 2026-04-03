'use client'

import { useEffect, useState } from 'react'
import { KPICard } from '@/components/KPICard'
import { TrendChart } from '@/components/TrendChart'
import { PeakHourChart } from '@/components/PeakHourChart'
import { formatCurrency } from '@/lib/utils'
import { DollarSign, CreditCard, BedDouble, TrendingUp, RefreshCw } from 'lucide-react'
import { format } from 'date-fns'

interface DashboardData {
  kpi: {
    todayRevenue:          number
    yesterdayRevenue:      number
    revenueChange:         number
    todayTransactions:     number
    yesterdayTransactions: number
    occupancyRate:         number
    occupiedRooms:         number
    totalRooms:            number
  }
  trend:     { date: string; revenue: number; transactions: number }[]
  peakHours: { hour: number; label: string; revenue: number; transactions: number }[]
}

export default function DashboardPage() {
  const [data,    setData]    = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  async function load() {
    setLoading(true)
    try {
      const res = await fetch('/api/dashboard')
      if (res.ok) {
        setData(await res.json())
        setLastUpdated(new Date())
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const txChange = data
    ? data.kpi.yesterdayTransactions === 0
      ? 100
      : Math.round(((data.kpi.todayTransactions - data.kpi.yesterdayTransactions) / data.kpi.yesterdayTransactions) * 100)
    : 0

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            {format(new Date(), 'EEEE, MMMM d yyyy')}
            {lastUpdated && ` · Updated ${format(lastUpdated, 'HH:mm')}`}
          </p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      {loading && !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-100 h-36 animate-pulse" />
          ))}
        </div>
      ) : data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <KPICard
            title="Today's Revenue"
            value={data.kpi.todayRevenue}
            format="currency"
            change={data.kpi.revenueChange}
            subtitle="vs yesterday"
            icon={<DollarSign className="w-5 h-5" />}
          />
          <KPICard
            title="Yesterday Revenue"
            value={data.kpi.yesterdayRevenue}
            format="currency"
            subtitle={formatCurrency(data.kpi.yesterdayRevenue)}
            icon={<TrendingUp className="w-5 h-5" />}
          />
          <KPICard
            title="Today's Transactions"
            value={data.kpi.todayTransactions}
            format="number"
            change={txChange}
            subtitle="vs yesterday"
            icon={<CreditCard className="w-5 h-5" />}
          />
          <KPICard
            title="Occupancy Rate"
            value={data.kpi.occupancyRate}
            format="percent"
            subtitle={`${data.kpi.occupiedRooms} / ${data.kpi.totalRooms} rooms`}
            icon={<BedDouble className="w-5 h-5" />}
          />
        </div>
      ) : null}

      {/* Charts */}
      {data && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <TrendChart data={data.trend} />
          <PeakHourChart data={data.peakHours} />
        </div>
      )}

      {/* Quick stats bar */}
      {data && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-6 py-4 grid grid-cols-3 divide-x divide-gray-100">
          <div className="pr-6 text-center">
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(data.kpi.yesterdayRevenue)}</p>
            <p className="text-xs text-gray-400 mt-0.5">Yesterday Total</p>
          </div>
          <div className="px-6 text-center">
            <p className="text-2xl font-bold text-gray-900">{data.kpi.yesterdayTransactions}</p>
            <p className="text-xs text-gray-400 mt-0.5">Yesterday Transactions</p>
          </div>
          <div className="pl-6 text-center">
            <p className={`text-2xl font-bold ${data.kpi.revenueChange >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
              {data.kpi.revenueChange >= 0 ? '+' : ''}{data.kpi.revenueChange}%
            </p>
            <p className="text-xs text-gray-400 mt-0.5">Revenue Change</p>
          </div>
        </div>
      )}
    </div>
  )
}
