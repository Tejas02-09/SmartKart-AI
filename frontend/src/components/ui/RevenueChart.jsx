import React from 'react'

export default function RevenueChart({ data = [], labelKey = 'month', valueKey = 'revenue' }) {
  if (!data.length) {
    return <div className="card p-6 text-center text-sm text-gray-500 dark:text-slate-400">No sales data yet</div>
  }
  const max = Math.max(...data.map(d => d[valueKey] || 0), 1)
  return (
    <div className="card p-5">
      <p className="text-sm font-medium text-gray-500 dark:text-slate-400 mb-4">Revenue trend</p>
      <div className="flex items-end gap-2 h-40">
        {data.map((d) => {
          const h = Math.max(8, ((d[valueKey] || 0) / max) * 100)
          return (
            <div key={d[labelKey]} className="flex-1 flex flex-col items-center gap-1 min-w-0">
              <div
                className="w-full rounded-t-md bg-gradient-to-t from-primary-600 to-primary-400 dark:from-primary-500 dark:to-primary-300 transition-all"
                style={{ height: `${h}%` }}
                title={`${d[labelKey]}: ${(d[valueKey] || 0).toLocaleString('en-IN')}`}
              />
              <span className="text-[10px] text-gray-400 dark:text-slate-500 truncate w-full text-center">{d[labelKey]?.slice(-2) || ''}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}