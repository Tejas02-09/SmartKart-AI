import { createSlice } from '@reduxjs/toolkit'

const STORAGE_KEY = 'smartcart-theme'

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'dark' || saved === 'light') return saved
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark'
  } catch { /* ignore */ }
  return 'light'
}

function applyTheme(theme) {
  const root = document.documentElement
  if (theme === 'dark') root.classList.add('dark')
  else root.classList.remove('dark')
  try { localStorage.setItem(STORAGE_KEY, theme) } catch { /* ignore */ }
}

const initialTheme = typeof document !== 'undefined' ? getInitialTheme() : 'light'
if (typeof document !== 'undefined') applyTheme(initialTheme)

const themeSlice = createSlice({
  name: 'theme',
  initialState: { mode: initialTheme },
  reducers: {
    setTheme(state, action) {
      state.mode = action.payload
      applyTheme(action.payload)
    },
    toggleTheme(state) {
      state.mode = state.mode === 'dark' ? 'light' : 'dark'
      applyTheme(state.mode)
    }
  }
})

export const { setTheme, toggleTheme } = themeSlice.actions
export default themeSlice.reducer
