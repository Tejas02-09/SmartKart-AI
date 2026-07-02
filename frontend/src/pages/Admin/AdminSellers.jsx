import React, { useEffect, useState } from 'react'
import axios from '../../utils/axios'
import toast from 'react-hot-toast'
import LoadingSpinner from '../../components/LoadingSpinner'
import PageHeader from '../../components/ui/PageHeader'
import StatusBadge from '../../components/ui/StatusBadge'

export default function AdminSellers() {
  const [sellers, setSellers] = useState([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    axios.get('/admin/sellers')
      .then(r => setSellers(r.data.sellers || []))
      .catch(() => toast.error('Failed to load sellers'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const toggleBlock = async (seller) => {
    const action = seller.isBlocked ? 'unblock' : 'block'
    if (!window.confirm(`${action} seller ${seller.shopName || seller.name}?`)) return
    try {
      await axios.put(`/admin/sellers/${seller._id}/${action}`)
      toast.success(`Seller ${action}ed`)
      load()
    } catch {
      toast.error('Action failed')
    }
  }

  if (loading) return <LoadingSpinner label="Loading sellers..." />

  return (
    <div>
      <PageHeader title="Sellers" subtitle={`${sellers.length} marketplace sellers`} />
      <div className="table-panel">
        <table className="portal-table">
          <thead>
            <tr>
              <th>Shop</th>
              <th>Owner</th>
              <th>Email</th>
              <th>Products</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sellers.map(s => (
              <tr key={s._id}>
                <td className="font-medium">{s.shopName || '—'}</td>
                <td>{s.name}</td>
                <td>{s.email}</td>
                <td className="text-sm">
                  <span className="font-medium">{s.productCount ?? 0}</span>
                  {(s.pendingCount > 0) && (
                    <span className="text-amber-600 dark:text-amber-400 ml-1">({s.pendingCount} pending)</span>
                  )}
                </td>
                <td>
                  <StatusBadge status={s.isBlocked ? 'Blocked' : 'Active'} />
                </td>
                <td>
                  <button onClick={() => toggleBlock(s)} className={`text-sm hover:underline ${s.isBlocked ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                    {s.isBlocked ? 'Unblock' : 'Block'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
