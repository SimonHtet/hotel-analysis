'use client'

import { cn, formatCurrency, formatNumber } from '@/lib/utils'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface KPICardProps {
  title:      string
  value:      string | number
  subtitle?:  string
  change?:    number        // % change (positive = up)
  icon?:      React.ReactNode
  format?:    'currency' | 'number' | 'percent' | 'raw'
  className?: string
}

export function KPICard({ title, value, subtitle, change, icon, format = 'raw', className }: KPICardProps) {
  const displayValue =
    format === 'currency' ? formatCurrency(Number(value)) :
    format === 'number'   ? formatNumber(Number(value))   :
    format === 'percent'  ? `${value}%`                   :
    String(value)

  const isUp   = change !== undefined && change > 0
  const isDown = change !== undefined && change < 0
  const isFlat = change !== undefined && change === 0

  return (
    <div className={cn(
      'bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col gap-3 hover:shadow-md transition-shadow',
      className
    )}>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-500 uppercase tracking-wide">{title}</span>
        {icon && (
          <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600">
            {icon}
          </div>
        )}
      </div>

      <div className="text-3xl font-bold text-gray-900 tracking-tight">{displayValue}</div>

      <div className="flex items-center gap-2">
        {change !== undefined && (
          <span className={cn(
            'inline-flex items-center gap-1 text-sm font-semibold px-2 py-0.5 rounded-full',
            isUp   && 'text-emerald-700 bg-emerald-50',
            isDown && 'text-red-600 bg-red-50',
            isFlat && 'text-gray-500 bg-gray-100',
          )}>
            {isUp   && <TrendingUp  className="w-3.5 h-3.5" />}
            {isDown && <TrendingDown className="w-3.5 h-3.5" />}
            {isFlat && <Minus className="w-3.5 h-3.5" />}
            {isUp ? '+' : ''}{change}%
          </span>
        )}
        {subtitle && <span className="text-sm text-gray-400">{subtitle}</span>}
      </div>
    </div>
  )
}
