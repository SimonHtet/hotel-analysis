import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { startOfDay, endOfDay } from 'date-fns'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const hotelId = (session.user as any).hotelId as string

  const rooms = await prisma.room.findMany({
    where: { hotelId },
    include: {
      complaints: {
        where: { status: { not: 'RESOLVED' } },
        orderBy: { createdAt: 'desc' },
        take: 3,
      },
    },
    orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }],
  })

  // Today's revenue per room
  const today    = startOfDay(new Date())
  const todayEnd = endOfDay(new Date())

  const todayRevenue = await prisma.transaction.groupBy({
    by:    ['roomId'],
    where: { hotelId, date: { gte: today, lte: todayEnd } },
    _sum:  { revenue: true },
    _count:{ id: true },
  })

  const revenueMap: Record<string, { revenue: number; count: number }> = {}
  for (const r of todayRevenue) {
    if (r.roomId) revenueMap[r.roomId] = { revenue: r._sum.revenue ?? 0, count: r._count.id }
  }

  // Total revenue per room (all time)
  const totalRevenue = await prisma.transaction.groupBy({
    by:    ['roomId'],
    where: { hotelId },
    _sum:  { revenue: true },
    _count:{ id: true },
  })
  const totalMap: Record<string, { revenue: number; count: number }> = {}
  for (const r of totalRevenue) {
    if (r.roomId) totalMap[r.roomId] = { revenue: r._sum.revenue ?? 0, count: r._count.id }
  }

  const result = rooms.map(room => ({
    id:           room.id,
    roomNumber:   room.roomNumber,
    floor:        room.floor,
    type:         room.type,
    status:       room.status,
    pricePerNight: room.pricePerNight,
    guestName:    room.guestName,
    checkIn:      room.checkIn,
    checkOut:     room.checkOut,
    todayRevenue: Math.round((revenueMap[room.id]?.revenue ?? 0) * 100) / 100,
    totalRevenue: Math.round((totalMap[room.id]?.revenue ?? 0) * 100) / 100,
    totalTransactions: totalMap[room.id]?.count ?? 0,
    openComplaints: room.complaints.length,
    complaints:   room.complaints,
  }))

  return NextResponse.json({ rooms: result })
}

// PATCH /api/rooms — update room status (manager only for ISSUE, staff for CLEANING→AVAILABLE)
export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const role    = (session.user as any).role as string
  const hotelId = (session.user as any).hotelId as string
  const body    = await req.json() as { roomId: string; status: string }

  // Only managers can mark ISSUE; staff can only toggle CLEANING ↔ AVAILABLE
  const room = await prisma.room.findFirst({ where: { id: body.roomId, hotelId } })
  if (!room) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  if (body.status === 'ISSUE' && role !== 'MANAGER') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const updated = await prisma.room.update({
    where: { id: body.roomId },
    data:  { status: body.status as any },
  })

  return NextResponse.json({ room: updated })
}
