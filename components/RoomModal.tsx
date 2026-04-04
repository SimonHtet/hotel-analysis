'use client'

import { RoomData, RoomStatus } from './RoomGrid'
import { formatCurrency } from '@/lib/utils'
import { X, User, Calendar, DollarSign, AlertTriangle, CheckCircle } from 'lucide-react'
import { format } from 'date-fns'

interface RoomModalProps {
  room:           RoomData
  userRole:       string
  onClose:        () => void
  onStatusChange: (status: RoomStatus) => void
}

const STATUS_ACTIONS: Record<RoomStatus, { label: string; next: RoomStatus; color: string }[]> = {
  AVAILABLE: [{ label: 'Mark Cleaning', next: 'CLEANING', color: 'bg-amber-500 hover:bg-amber-600' }],
  OCCUPIED:  [{ label: 'Mark Cleaning', next: 'CLEANING', color: 'bg-amber-500 hover:bg-amber-600' }],
  CLEANING:  [{ label: 'Mark Available', next: 'AVAILABLE', color: 'bg-emerald-600 hover:bg-emerald-700' }],
  ISSUE:     [{ label: 'Mark Available', next: 'AVAILABLE', color: 'bg-emerald-600 hover:bg-emerald-700' }],
}

const STATUS_COLOR: Record<RoomStatus, string> = {
  AVAILABLE: 'bg-emerald-100 text-emerald-700',
  OCCUPIED:  'bg-blue-100 text-blue-700',
  CLEANING:  'bg-amber-100 text-amber-700',
  ISSUE:     'bg-red-100 text-red-700',
}

export function RoomModal({ room, userRole, onClose, onStatusChange }: RoomModalProps) {
  const actions = STATUS_ACTIONS[room.status] ?? []

  async function handleStatusChange(next: RoomStatus) {
    try {
      const res = await fetch('/api/rooms', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId: room.id, status: next }),
      })
      if (res.ok) onStatusChange(next)
    } catch (e) {
      console.error(e)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600 font-bold text-lg">
              {room.roomNumber}
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Room {room.roomNumber}</h2>
              <p className="text-xs text-gray-400">{room.type} · Floor {room.floor}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_COLOR[room.status]}`}>
              {room.status}
            </span>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-4 space-y-4">
          {/* Guest info */}
          {room.guestName && (
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
              <User className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{room.guestName}</p>
                <p className="text-xs text-gray-400">
                  {room.checkIn  ? format(new Date(room.checkIn),  'MMM d') : '—'} →{' '}
                  {room.checkOut ? format(new Date(room.checkOut), 'MMM d') : '—'}
                </p>
              </div>
              <span className="text-sm font-bold text-gray-700">{formatCurrency(room.pricePerNight)}<span className="text-xs font-normal text-gray-400">/night</span></span>
            </div>
          )}

          {/* Revenue stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center p-3 bg-brand-50 rounded-xl">
              <p className="text-lg font-bold text-brand-700">{formatCurrency(room.todayRevenue)}</p>
              <p className="text-xs text-brand-500 mt-0.5">Today</p>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-xl">
              <p className="text-lg font-bold text-gray-700">{formatCurrency(room.totalRevenue)}</p>
              <p className="text-xs text-gray-400 mt-0.5">Total</p>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-xl">
              <p className="text-lg font-bold text-gray-700">{room.totalTransactions}</p>
              <p className="text-xs text-gray-400 mt-0.5">Txns</p>
            </div>
          </div>

          {/* Complaints */}
          {room.complaints.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Open Issues</p>
              <div className="space-y-2">
                {room.complaints.map(c => (
                  <div key={c.id} className="flex items-start gap-2 p-2.5 bg-red-50 rounded-lg">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-500 mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-red-700">{c.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {room.complaints.length === 0 && (
            <div className="flex items-center gap-2 text-emerald-600 text-sm">
              <CheckCircle className="w-4 h-4" />
              No open complaints
            </div>
          )}
        </div>

        {/* Actions */}
        {actions.length > 0 && (
          <div className="px-6 pb-5 flex gap-2">
            {actions.map(action => (
              <button
                key={action.next}
                onClick={() => handleStatusChange(action.next)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-colors ${action.color}`}
              >
                {action.label}
              </button>
            ))}
            {userRole === 'MANAGER' && room.status !== 'ISSUE' && (
              <button
                onClick={() => handleStatusChange('ISSUE')}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 transition-colors"
              >
                Flag Issue
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
