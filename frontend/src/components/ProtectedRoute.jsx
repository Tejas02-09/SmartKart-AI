import React, { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import axios from '../utils/axios'

export default function ProtectedRoute({ children }){
  const [loading, setLoading] = useState(true)
  const [authed, setAuthed] = useState(false)
  const location = useLocation()

  useEffect(()=>{
    const token = localStorage.getItem('smartcart_token')
    if(!token){ setAuthed(false); setLoading(false); return }
    // verify by fetching profile
    axios.get('/auth/profile').then(()=>{ setAuthed(true) }).catch(()=>{ setAuthed(false) }).finally(()=>setLoading(false))
  },[])

  if(loading) return <div className="flex items-center justify-center h-64">Loading...</div>
  if(!authed) return <Navigate to="/login" state={{ from: location }} replace />
  return children
}
