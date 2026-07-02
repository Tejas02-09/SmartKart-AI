import React from 'react'

export default function SalesChart({ data = [], labelKey = 'date', valueKey = 'revenue', title = 'Sales trend' }) {
  if (!data.length) {
    return <div className="card p-6 text-center text-sm text-muted">No sales data yet</div>
  }
  const max = Math.max(...data.map(d => d[valueKey] || 0), 1)
  return (
    <div className="card p-5">
      <p className="text-sm font-medium text-muted mb-4">{title}</p>
      <div className="flex items-end gap-1.5 h-36">
        {data.map((d) => {
          const h = Math.max(6, ((d[valueKey] || 0) / max) * 100)
          const label = d[labelKey]?.slice(5) || ''
          return (
            <div key={d[labelKey]} className="flex-1 flex flex-col items-center gap-1 min-w-0" title={`${d[labelKey]}: ${(d[valueKey] || 0).toLocaleString('en-IN')}`}>
              <div className="w-full rounded-t bg-gradient-to-t from-emerald-600 to-emerald-400 dark:from-emerald-500 dark:to-emerald-300" style={{ height: `${h}%` }} />
              <span className="text-[9px] text-muted truncate w-full text-center">{label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}