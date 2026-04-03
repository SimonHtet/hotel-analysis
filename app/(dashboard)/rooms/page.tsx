'use client'

import { useEffect, useState } from 'react'
import { RoomGrid, RoomData, RoomStatus } from '@/components/RoomGrid'
import { useSession } from 'next-auth/react'
import { RefreshCw, BedDouble } from 'lucide-react'

export default function RoomsPage() {
  const { data: session } = useSession()
  const role = (session?.user as any)?.role as string ?? 'STAFF'

  const [rooms,   setRooms]   = useState<RoomData[]>([])
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      const res = await fetch('/api/rooms')
      if (res.ok) {
        const json = await res.json()
        setRooms(json.rooms)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  function handleStatusChange(roomId: string, status: RoomStatus) {
    setRooms(prev => prev.map(r => r.id === roomId ? { ...r, status } : r))
  }

  const statuses = ['AVAILABLE', 'OCCUPIED', 'CLEANING', 'ISSUE'] as const
  const counts   = statuses.reduce((acc, s) => {
    acc[s] = rooms.filter(r => r.status === s).length
    return acc
  }, {} as Record<string, number>)

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Room Map</h1>
          <p className="text-sm text-gray-400 mt-0.5">Live room status · click any room for details</p>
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

      {/* Summary strip */}
      {!loading && rooms.length > 0 && (
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Available', count: counts.AVAILABLE, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
            { label: 'Occupied',  count: counts.OCCUPIED,  color: 'text-blue-700 bg-blue-50 border-blue-200'          },
            { label: 'Cleaning',  count: counts.CLEANING,  color: 'text-amber-700 bg-amber-50 border-amber-200'        },
            { label: 'Issue',     count: counts.ISSUE,     color: 'text-red-700 bg-red-50 border-red-200'              },
          ].map(s => (
            <div key={s.label} className={`rounded-xl border px-4 py-3 text-center ${s.color}`}>
              <p className="text-2xl font-bold">{s.count}</p>
              <p className="text-xs font-medium mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Grid */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-gray-400">
            <RefreshCw className="w-8 h-8 animate-spin" />
            <p className="text-sm">Loading room map…</p>
          </div>
        ) : rooms.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-gray-400">
            <BedDouble className="w-10 h-10 opacity-40" />
            <p>No rooms found. Run the seed script to populate demo data.</p>
          </div>
        ) : (
          <RoomGrid rooms={rooms} userRole={role} onStatusChange={handleStatusChange} />
        )}
      </div>
    </div>
  )
}
