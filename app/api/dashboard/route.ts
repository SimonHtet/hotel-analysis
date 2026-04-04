import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { subDays, startOfDay, endOfDay, format } from 'date-fns'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const hotelId = (session.user as any).hotelId as string
  const now     = new Date()
  const today   = startOfDay(now)
  const todayEnd   = endOfDay(now)
  const yesterday  = startOfDay(subDays(now, 1))
  const yesterdayEnd = endOfDay(subDays(now, 1))

  // ── Today & Yesterday revenue ─────────────────────────────────────────────
  const [todayAgg, yesterdayAgg] = await Promise.all([
    prisma.transaction.aggregate({
      where: { hotelId, date: { gte: today, lte: todayEnd } },
      _sum:   { revenue: true },
      _count: { id: true },
    }),
    prisma.transaction.aggregate({
      where: { hotelId, date: { gte: yesterday, lte: yesterdayEnd } },
      _sum:   { revenue: true },
      _count: { id: true },
    }),
  ])

  // ── 7-day trend ───────────────────────────────────────────────────────────
  const sevenDaysAgo = startOfDay(subDays(now, 6))
  const rawTrend = await prisma.transaction.findMany({
    where: { hotelId, date: { gte: sevenDaysAgo, lte: todayEnd } },
    select: { date: true, revenue: true },
  })

  const trendMap: Record<string, { revenue: number; transactions: number }> = {}
  for (let i = 6; i >= 0; i--) {
    const label = format(subDays(now, i), 'MMM d')
    trendMap[label] = { revenue: 0, transactions: 0 }
  }
  for (const tx of rawTrend) {
    const label = format(new Date(tx.date), 'MMM d')
    if (trendMap[label]) {
      trendMap[label].revenue      += tx.revenue
      trendMap[label].transactions += 1
    }
  }
  const trend = Object.entries(trendMap).map(([date, v]) => ({
    date,
    revenue:      Math.round(v.revenue * 100) / 100,
    transactions: v.transactions,
  }))

  // ── Peak hour analysis (last 7 days) ──────────────────────────────────────
  const hourlyRaw = await prisma.transaction.findMany({
    where: { hotelId, date: { gte: sevenDaysAgo, lte: todayEnd } },
    select: { hour: true, revenue: true },
  })

  const hourMap: Record<number, { revenue: number; transactions: number }> = {}
  for (let h = 0; h < 24; h++) hourMap[h] = { revenue: 0, transactions: 0 }
  for (const tx of hourlyRaw) {
    hourMap[tx.hour].revenue      += tx.revenue
    hourMap[tx.hour].transactions += 1
  }
  const peakHours = Object.entries(hourMap).map(([h, v]) => ({
    hour:         parseInt(h),
    label:        formatHour(parseInt(h)),
    revenue:      Math.round(v.revenue * 100) / 100,
    transactions: v.transactions,
  }))

  // ── Occupancy ─────────────────────────────────────────────────────────────
  const [totalRooms, occupiedRooms] = await Promise.all([
    prisma.room.count({ where: { hotelId } }),
    prisma.room.count({ where: { hotelId, status: 'OCCUPIED' } }),
  ])
  const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0

  // ── Response ──────────────────────────────────────────────────────────────
  const todayRevenue     = todayAgg._sum.revenue     ?? 0
  const yesterdayRevenue = yesterdayAgg._sum.revenue ?? 0
  const revenueChange    = yesterdayRevenue === 0
    ? 100
    : Math.round(((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100)

  return NextResponse.json({
    kpi: {
      todayRevenue:     Math.round(todayRevenue * 100) / 100,
      yesterdayRevenue: Math.round(yesterdayRevenue * 100) / 100,
      revenueChange,
      todayTransactions:     todayAgg._count.id,
      yesterdayTransactions: yesterdayAgg._count.id,
      occupancyRate,
      occupiedRooms,
      totalRooms,
    },
    trend,
    peakHours,
  })
}

function formatHour(h: number): string {
  if (h === 0)  return '12am'
  if (h < 12)   return `${h}am`
  if (h === 12) return '12pm'
  return `${h - 12}pm`
}
