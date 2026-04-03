import { PrismaClient, RoomStatus, RoomType, TransactionType, Role, ComplaintStatus } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { subDays, setHours, setMinutes } from 'date-fns'

const prisma = new PrismaClient()

const HOTEL_ID = 'demo-hotel-001'

// Weighted random: peak hours (8-11am, 6-10pm) get more transactions
function weightedHour(): number {
  const peaks = [7,8,9,10,11,18,19,20,21,22]
  const off   = [0,1,2,3,4,5,6,12,13,14,15,16,17,23]
  return Math.random() < 0.65
    ? peaks[Math.floor(Math.random() * peaks.length)]
    : off[Math.floor(Math.random() * off.length)]
}

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min
}

async function main() {
  // ── Clean slate ──────────────────────────────────────────────────────────
  await prisma.complaint.deleteMany()
  await prisma.transaction.deleteMany()
  await prisma.room.deleteMany()
  await prisma.user.deleteMany()
  await prisma.hotel.deleteMany()

  // ── Hotel ─────────────────────────────────────────────────────────────────
  const hotel = await prisma.hotel.create({
    data: { id: HOTEL_ID, name: 'Grand Horizon Hotel', timezone: 'Asia/Yangon' },
  })

  // ── Users ─────────────────────────────────────────────────────────────────
  await prisma.user.createMany({
    data: [
      {
        email: 'manager@grandhotel.com',
        password: await bcrypt.hash('manager123', 10),
        name: 'Alex Manager',
        role: Role.MANAGER,
        hotelId: hotel.id,
      },
      {
        email: 'staff@grandhotel.com',
        password: await bcrypt.hash('staff123', 10),
        name: 'Sam Staff',
        role: Role.STAFF,
        hotelId: hotel.id,
      },
    ],
  })

  // ── Rooms (4 floors × 10 rooms) ──────────────────────────────────────────
  const floors = [1, 2, 3, 4]
  const roomNumbers = ['01','02','03','04','05','06','07','08','09','10']

  const roomStatuses: RoomStatus[] = [
    RoomStatus.OCCUPIED, RoomStatus.OCCUPIED, RoomStatus.OCCUPIED,
    RoomStatus.OCCUPIED, RoomStatus.OCCUPIED, RoomStatus.OCCUPIED,
    RoomStatus.AVAILABLE, RoomStatus.AVAILABLE,
    RoomStatus.CLEANING, RoomStatus.ISSUE,
  ]

  const roomTypes: RoomType[] = [
    RoomType.STANDARD, RoomType.STANDARD, RoomType.STANDARD, RoomType.STANDARD,
    RoomType.DELUXE,   RoomType.DELUXE,   RoomType.DELUXE,
    RoomType.SUITE,    RoomType.FAMILY,   RoomType.STANDARD,
  ]

  const roomPrices: Record<RoomType, number> = {
    STANDARD: 89,
    DELUXE:   149,
    SUITE:    249,
    FAMILY:   179,
  }

  const guestNames = [
    'Aung Ko Ko','Thida Win','Mg Mg Lwin','Su Su Htwe','Kyaw Zin Tun',
    'Aye Aye Moe','Zaw Lin','Naw Paw','Htet Htet','David Chen',
    'Sarah Lee','James Wu','Maria Santos','Rahul Patel','Emma Johnson',
  ]

  const roomRecords: { id: string; floor: number; roomNumber: string; pricePerNight: number }[] = []

  for (const floor of floors) {
    for (let i = 0; i < 10; i++) {
      const status  = roomStatuses[i]
      const type    = roomTypes[i]
      const price   = roomPrices[type]
      const rNum    = `${floor}${roomNumbers[i]}`
      const guest   = status === RoomStatus.OCCUPIED ? guestNames[Math.floor(Math.random() * guestNames.length)] : undefined
      const checkIn = status === RoomStatus.OCCUPIED ? subDays(new Date(), Math.floor(rand(1, 4))) : undefined
      const checkOut= status === RoomStatus.OCCUPIED ? subDays(new Date(), -Math.floor(rand(1, 5))) : undefined

      const room = await prisma.room.create({
        data: {
          hotelId: hotel.id,
          roomNumber: rNum,
          floor,
          type,
          status,
          pricePerNight: price,
          guestName: guest,
          checkIn,
          checkOut,
        },
      })
      roomRecords.push({ id: room.id, floor, roomNumber: rNum, pricePerNight: price })
    }
  }

  // ── Transactions (last 30 days) ───────────────────────────────────────────
  const txData: {
    hotelId: string; roomId: string; date: Date; hour: number;
    revenue: number; type: TransactionType; guestName?: string;
  }[] = []

  for (let daysAgo = 29; daysAgo >= 0; daysAgo--) {
    const baseDate = subDays(new Date(), daysAgo)

    // Weekend bump
    const dow = baseDate.getDay() // 0=Sun,6=Sat
    const isWeekend = dow === 0 || dow === 6
    const txCount = Math.floor(rand(isWeekend ? 55 : 35, isWeekend ? 80 : 60))

    for (let t = 0; t < txCount; t++) {
      const hour = weightedHour()
      const txDate = setMinutes(setHours(baseDate, hour), Math.floor(rand(0, 59)))
      const room = roomRecords[Math.floor(Math.random() * roomRecords.length)]
      const txType: TransactionType = Math.random() < 0.65
        ? TransactionType.ROOM
        : Math.random() < 0.6
          ? TransactionType.FOOD
          : TransactionType.SERVICE
      const revenue = txType === TransactionType.ROOM
        ? room.pricePerNight * (1 + rand(-0.05, 0.05))
        : txType === TransactionType.FOOD
          ? rand(8, 65)
          : rand(15, 120)

      txData.push({
        hotelId: hotel.id,
        roomId:  room.id,
        date:    txDate,
        hour,
        revenue: Math.round(revenue * 100) / 100,
        type:    txType,
        guestName: guestNames[Math.floor(Math.random() * guestNames.length)],
      })
    }
  }

  // Batch insert
  await prisma.transaction.createMany({ data: txData })

  // ── Complaints ────────────────────────────────────────────────────────────
  const issueRooms = roomRecords.filter((_, i) => i % 10 === 9) // last room on each floor
  const openComplaints = [
    'AC not cooling properly',
    'Hot water unavailable',
    'TV remote missing',
    'Noisy neighbors reported',
  ]
  for (const room of issueRooms) {
    await prisma.complaint.create({
      data: {
        roomId:      room.id,
        description: openComplaints[Math.floor(Math.random() * openComplaints.length)],
        status:      ComplaintStatus.OPEN,
      },
    })
  }

  // A few resolved complaints on other rooms
  for (let i = 0; i < 6; i++) {
    const room = roomRecords[Math.floor(Math.random() * roomRecords.length)]
    await prisma.complaint.create({
      data: {
        roomId:      room.id,
        description: 'Resolved maintenance issue',
        status:      ComplaintStatus.RESOLVED,
        resolvedAt:  subDays(new Date(), Math.floor(rand(1, 10))),
      },
    })
  }

  console.log('✅  Seed complete')
  console.log('   Hotel : Grand Horizon Hotel')
  console.log('   Rooms : 40 (4 floors × 10)')
  console.log('   Txns  :', txData.length)
  console.log('\n   Login credentials:')
  console.log('   Manager : manager@grandhotel.com / manager123')
  console.log('   Staff   : staff@grandhotel.com  / staff123')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
