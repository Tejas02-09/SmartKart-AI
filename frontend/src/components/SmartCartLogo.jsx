import React, { useId } from 'react'
import { Link } from 'react-router-dom'

function LogoMark({ className = 'w-9 h-9 sm:w-10 sm:h-10' }) {
  const uid = useId().replace(/:/g, '')
  const bg = `sc-bg-${uid}`

  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden>
      <defs>
        <linearGradient id={bg} x1="8" y1="6" x2="40" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2563EB" />
          <stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="12" fill={`url(#${bg})`} />
      <path
        d="M14 16h3l1.6 8.2a1.8 1.8 0 0 0 1.77 1.45h11.26a1.8 1.8 0 0 0 1.77-1.45L35 20H17"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21 16v-2.2a3.2 3.2 0 0 1 6.4 0V16"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="20" cy="31" r="2.2" fill="#F97316" />
      <circle cx="30" cy="31" r="2.2" fill="#F97316" />
    </svg>
  )
}

export default function SmartCartLogo({ compact = false, className = '' }) {
  return (
    <Link
      to="/"
      className={`inline-flex items-center gap-2 shrink-0 group ${className}`}
      aria-label="SmartCart home"
    >
      <div className="shrink-0 transition-transform duration-200 group-hover:scale-[1.04]">
        <LogoMark />
      </div>
      {!compact && (
        <span className="text-[1.35rem] sm:text-[1.45rem] font-bold tracking-tight text-slate-900 dark:text-white select-none">
          Smart<span className="text-primary-600 dark:text-primary-400">Cart</span>
        </span>
      )}
    </Link>
  )
}

export { LogoMark }
