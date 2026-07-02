import React from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { setTheme } from '../features/theme/themeSlice'

export default function ThemeToggle({ className = '' }) {
  const mode = useSelector(state => state.theme.mode)
  const dispatch = useDispatch()
  const isDark = mode === 'dark'

  return (
    <button
      type="button"
      onClick={() => dispatch(setTheme(isDark ? 'light' : 'dark'))}
      className={`theme-toggle-btn ${className}`}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
      ) : (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
      )}
    </button>
  )
}

export function ThemeSettings() {
  const mode = useSelector(state => state.theme.mode)
  const dispatch = useDispatch()

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500 dark:text-slate-400">Choose how SmartCart looks on your device.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          { id: 'light', label: 'Bright Mode', desc: 'Clean white interface', icon: '☀️', preview: 'bg-white border-gray-200' },
          { id: 'dark', label: 'Dark Mode', desc: 'Easy on the eyes at night', icon: '🌙', preview: 'bg-slate-900 border-slate-600' }
        ].map(opt => (
          <button
            key={opt.id}
            type="button"
            onClick={() => dispatch(setTheme(opt.id))}
            className={`text-left p-4 rounded-xl border-2 transition-all ${
              mode === opt.id
                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 shadow-glow'
                : 'border-gray-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-700'
            }`}
          >
            <div className={`h-16 rounded-lg border mb-3 ${opt.preview}`} />
            <div className="flex items-center gap-2">
              <span className="text-xl">{opt.icon}</span>
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">{opt.label}</p>
                <p className="text-xs text-gray-500 dark:text-slate-400">{opt.desc}</p>
              </div>
              {mode === opt.id && (
                <span className="ml-auto text-primary-600 dark:text-primary-400 text-sm font-bold">✓ Active</span>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
