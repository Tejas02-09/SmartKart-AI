import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { Toaster } from 'react-hot-toast'
import App from './App'
import store from './store/store'
import './styles/main.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
        <Toaster
          toastOptions={{
            className: 'dark:!bg-slate-800 dark:!text-slate-100 dark:!border dark:!border-slate-700',
            success: { iconTheme: { primary: '#2563eb', secondary: '#fff' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } }
          }}
        />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
)