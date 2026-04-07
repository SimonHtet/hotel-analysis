'use client'

import { cn } from '@/lib/utils'
import { useState } from 'react'
import { RoomModal } from './RoomModal'

export type RoomStatus = 'AVAILABLE' | 'OCCUPIED' | 'CLEANING' | 'ISSUE'
export type RoomType   = 'STANDARD' | 'DELUXE' | 'SUITE' | 'FAMILY'

export interface RoomData {
  id:                string
  roomNumber:        string
  floor:             number
  type:              RoomType
  status:            RoomStatus
  pricePerNight:     number
  guestName?:        string | null
  checkIn?:          string | null
  checkOut?:         string | null
  todayRevenue:      number
  totalRevenue:      number
  totalTransactions: number
  openComplaints:    number
  complaints:        { id: string; description: string; status: string; createdAt: string }[]
}

const STATUS_CONFIG: Record<RoomStatus, { label: string; bg: string; border: string; dot: string }> = {
  AVAILABLE: { label: 'Available', bg: 'bg-emerald-50', border: 'border-emerald-200', dot: 'bg-emerald-500' },
  OCCUPIED:  { label: 'Occupied',  bg: 'bg-blue-50',    border: 'border-blue-200',    dot: 'bg-blue-500'    },
  CLEANING:  { label: 'Cleaning',  bg: 'bg-amber-50',   border: 'border-amber-200',   dot: 'bg-amber-400'   },
  ISSUE:     { label: 'Issue',     bg: 'bg-red-50',     border: 'border-red-200',     dot: 'bg-red-500'     },
}

const TYPE_BADGE: Record<RoomType, string> = {
  STANDARD: 'STD',
  DELUXE:   'DLX',
  SUITE:    'STE',
  FAMILY:   'FAM',
}

function RoomCard({ room, onClick }: { room: RoomData; onClick: () => void }) {
  const cfg = STATUS_CONFIG[room.status]
  return (
    <button
      onClick={onClick}
      className={cn(
        'relative flex flex-col items-center justify-center rounded-xl border-2 p-2 gap-1',
        'w-full aspect-square cursor-pointer transition-all hover:scale-105 hover:shadow-md',
        cfg.bg, cfg.border
      )}
    >
      <span className="text-[10px] font-bold text-gray-500">{TYPE_BADGE[room.type]}</span>
      <span className="text-sm font-bold text-gray-800">{room.roomNumber}</span>
      <span className={cn('w-2 h-2 rounded-full', cfg.dot)} />
      {room.openComplaints > 0 && (
        <span className="absolute top-1 right-1 w-3.5 h-3.5 bg-red-500 text-white text-[8px] font-bold rounded-full flex items-center justify-center">
          {room.openComplaints}
        </span>
      )}
    </button>
  )
}

interface RoomGridProps {
  rooms:    RoomData[]
  userRole: string
  onStatusChange: (roomId: string, status: RoomStatus) => void
}

export function RoomGrid({ rooms, userRole, onStatusChange }: RoomGridProps) {
  const [selected, setSelected] = useState<RoomData | null>(null)

  // Group by floor descending (top floors first, like a real hotel map)
  const floors = Array.from(new Set(rooms.map(r => r.floor))).sort((a, b) => b - a)

  const statusCounts = rooms.reduce(
    (acc, r) => { acc[r.status] = (acc[r.status] ?? 0) + 1; return acc },
    {} as Record<string, number>
  )

  return (
    <>
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 mb-4">
        {(Object.keys(STATUS_CONFIG) as RoomStatus[]).map(s => (
          <span key={s} className="flex items-center gap-1.5 text-sm text-gray-600">
            <span className={cn('w-3 h-3 rounded-full', STATUS_CONFIG[s].dot)} />
            {STATUS_CONFIG[s].label}
            <span className="text-gray-400">({statusCounts[s] ?? 0})</span>
          </span>
        ))}
      </div>

      {/* Floor rows */}
      <div className="space-y-4">
        {floors.map(floor => {
          const floorRooms = rooms.filter(r => r.floor === floor)
          return (
            <div key={floor} className="flex items-center gap-3">
              <div className="w-16 flex-shrink-0 text-sm font-semibold text-gray-400 text-right pr-2">
                Floor {floor}
              </div>
              <div className="flex-1 grid grid-cols-10 gap-2">
                {floorRooms.map(room => (
                  <RoomCard key={room.id} room={room} onClick={() => setSelected(room)} />
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {selected && (
        <RoomModal
          room={selected}
          userRole={userRole}
          onClose={() => setSelected(null)}
          onStatusChange={(status) => {
            onStatusChange(selected.id, status)
            setSelected(prev => prev ? { ...prev, status } : null)
          }}
        />
      )}
    </>
  )
}
