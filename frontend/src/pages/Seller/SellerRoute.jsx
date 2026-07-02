import React, { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import axios from '../../utils/axios'
import LoadingSpinner from '../../components/LoadingSpinner'

export default function SellerRoute({ children }) {
  const [loading, setLoading] = useState(true)
  const [allowed, setAllowed] = useState(false)
  const location = useLocation()

  useEffect(() => {
    const token = localStorage.getItem('smartcart_token')
    if (!token) { setAllowed(false); setLoading(false); return }
    axios.get('/auth/profile')
      .then(r => setAllowed(r.data.user?.role === 'seller'))
      .catch(() => setAllowed(false))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner label="Checking seller access..." />
  if (!allowed) return <Navigate to="/login" state={{ from: location }} replace />
  return children
}