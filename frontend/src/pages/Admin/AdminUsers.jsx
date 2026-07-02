import React, { useEffect, useState } from 'react'
import axios from '../../utils/axios'
import LoadingSpinner from '../../components/LoadingSpinner'
import PageHeader from '../../components/ui/PageHeader'

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const load = (q = search) => {
    setLoading(true)
    const params = q.trim() ? `?search=${encodeURIComponent(q.trim())}` : ''
    axios.get(`/admin/customers${params}`)
      .then(r => setUsers(r.data.customers || []))
      .catch(() => setUsers([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load('') }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    load(search)
  }

  return (
    <div>
      <PageHeader title="Customers" subtitle="Registered buyers on the platform (customer role only)" />

      <form onSubmit={handleSearch} className="flex flex-wrap gap-2 mb-6">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by name or email..."
          className="input-field flex-1 max-w-md"
        />
        <button type="submit" className="btn-primary text-sm">Search</button>
        {search && (
          <button type="button" onClick={() => { setSearch(''); load('') }} className="btn-outline text-sm">
            Clear
          </button>
        )}
      </form>

      {loading ? (
        <LoadingSpinner label="Loading customers..." />
      ) : (
        <div className="table-panel">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {users.length ? users.map(u => (
                <tr key={u._id}>
                  <td className="font-medium">{u.name}</td>
                  <td>{u.email}</td>
                  <td className="capitalize">{u.role || 'customer'}</td>
                </tr>
              )) : (
                <tr><td colSpan={3} className="p-6 text-center text-muted">No customers found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
