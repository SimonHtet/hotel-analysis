import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { startOfDay, endOfDay, format, parseISO } from 'date-fns'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const hotelId = (session.user as any).hotelId as string
  const { searchParams } = req.nextUrl
  const from = searchParams.get('from')
  const to   = searchParams.get('to')

  const start = from ? startOfDay(parseISO(from)) : startOfDay(new Date(Date.now() - 29 * 86400000))
  const end   = to   ? endOfDay(parseISO(to))     : endOfDay(new Date())

  const txns = await prisma.transaction.findMany({
    where: { hotelId, date: { gte: start, lte: end } },
    select: { date: true, revenue: true, type: true },
    orderBy: { date: 'asc' },
  })

  const dayMap: Record<string, { date: string; revenue: number; room: number; food: number; service: number; transactions: number }> = {}

  for (const tx of txns) {
    const key = format(new Date(tx.date), 'yyyy-MM-dd')
    if (!dayMap[key]) dayMap[key] = { date: key, revenue: 0, room: 0, food: 0, service: 0, transactions: 0 }
    dayMap[key].revenue      += tx.revenue
    dayMap[key].transactions += 1
    if (tx.type === 'ROOM')    dayMap[key].room    += tx.revenue
    if (tx.type === 'FOOD')    dayMap[key].food    += tx.revenue
    if (tx.type === 'SERVICE') dayMap[key].service += tx.revenue
  }

  const daily = Object.values(dayMap).map(d => ({
    ...d,
    revenue: Math.round(d.revenue * 100) / 100,
    room:    Math.round(d.room    * 100) / 100,
    food:    Math.round(d.food    * 100) / 100,
    service: Math.round(d.service * 100) / 100,
  }))

  const totalRevenue      = daily.reduce((s, d) => s + d.revenue, 0)
  const totalTransactions = daily.reduce((s, d) => s + d.transactions, 0)
  const avgDailyRevenue   = daily.length > 0 ? totalRevenue / daily.length : 0

  return NextResponse.json({
    daily,
    summary: {
      totalRevenue:      Math.round(totalRevenue * 100) / 100,
      totalTransactions,
      avgDailyRevenue:   Math.round(avgDailyRevenue * 100) / 100,
      days:              daily.length,
    },
  })
}
