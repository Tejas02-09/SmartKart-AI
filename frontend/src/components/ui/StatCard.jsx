import React from 'react'

export default function StatCard({ label, value, sub, icon, trend, className = '' }) {
  return (
    <div className={`portal-stat-card ${className}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-gray-500 dark:text-slate-400">{label}</p>
        {icon && <span className="text-primary-500 opacity-80">{icon}</span>}
      </div>
      <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">{value}</p>
      {sub && <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">{sub}</p>}
      {trend != null && (
        <p className={`text-xs mt-2 font-medium ${trend >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
          {trend >= 0 ? '+' : ''}{trend}% vs last month
        </p>
      )}
    </div>
  )
}