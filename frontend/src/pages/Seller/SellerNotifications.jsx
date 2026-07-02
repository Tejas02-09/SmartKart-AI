import React, { useEffect, useState } from 'react'
import axios from '../../utils/axios'
import toast from 'react-hot-toast'
import LoadingSpinner from '../../components/LoadingSpinner'
import PageHeader from '../../components/ui/PageHeader'

export default function SellerNotifications() {
  const [items, setItems] = useState([])
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    axios.get('/seller/notifications')
      .then(r => {
        setItems(r.data.notifications || [])
        setUnread(r.data.unreadCount || 0)
      })
      .catch(() => toast.error('Failed to load notifications'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const markAll = async () => {
    await axios.put('/seller/notifications/read-all')
    toast.success('All marked as read')
    load()
  }

  const markOne = async (id) => {
    await axios.put(`/seller/notifications/${id}/read`)
    load()
  }

  if (loading) return <LoadingSpinner label="Loading notifications..." />

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle={unread ? `${unread} unread` : 'All caught up'}
        actions={unread > 0 ? <button type="button" onClick={markAll} className="btn-outline text-sm">Mark all read</button> : null}
      />
      <div className="space-y-3">
        {items.map(n => (
          <div
            key={n._id}
            onClick={() => !n.read && markOne(n._id)}
            className={`card p-4 cursor-pointer transition ${n.read ? 'opacity-75' : 'ring-1 ring-primary-200 dark:ring-primary-800'}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">{n.title}</p>
                <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">{n.message}</p>
                <p className="text-xs text-gray-400 mt-2">{new Date(n.createdAt).toLocaleString()}</p>
              </div>
              {!n.read && <span className="w-2 h-2 rounded-full bg-primary-500 shrink-0 mt-2" />}
            </div>
          </div>
        ))}
        {!items.length && (
          <div className="card p-12 text-center text-gray-500 dark:text-slate-400">No notifications yet</div>
        )}
      </div>
    </div>
  )
}
