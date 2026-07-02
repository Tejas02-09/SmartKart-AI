import React, { useEffect, useState } from 'react'
import axios from '../../utils/axios'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatCard from '../../components/ui/StatCard'
import PageHeader from '../../components/ui/PageHeader'
import RevenueChart from '../../components/ui/RevenueChart'
import { Link } from 'react-router-dom'

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    axios.get('/admin/stats')
      .then(r => setStats(r.data.stats))
      .catch(() => setStats(null))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner label="Loading platform overview..." />
  if (!stats) return <div className="text-red-600 dark:text-red-400">Could not load dashboard.</div>

  return (
    <div>
      <PageHeader
        title="Platform Overview"
        subtitle="Enterprise marketplace control center"
        actions={
          stats.pendingProducts > 0 ? (
            <Link to="/admin/approvals" className="btn-primary text-sm">
              {stats.pendingProducts} pending approval{stats.pendingProducts > 1 ? 's' : ''}
            </Link>
          ) : null
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard label="Platform Revenue" value={fmt(stats.totalRevenue)} sub="All paid orders" />
        <StatCard label="Today's Orders" value={stats.todayOrders || 0} sub={fmt(stats.todayRevenue)} />
        <StatCard label="Monthly Orders" value={stats.monthlyOrders || 0} sub="This calendar month" />
        <StatCard label="Payments" value={stats.paidPayments || 0} sub={`${stats.totalPayments || 0} total records`} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard label="Customers" value={stats.totalCustomers} />
        <StatCard label="Sellers" value={stats.totalSellers} />
        <StatCard label="Pending Approvals" value={stats.pendingProducts} sub="Requires action" />
        <StatCard label="Delivered Orders" value={stats.deliveredOrders || 0} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        <div className="xl:col-span-2">
          <RevenueChart data={stats.monthlyRevenue || []} />
        </div>
        <div className="card p-5">
          <p className="text-sm font-medium text-gray-500 dark:text-slate-400 mb-4">Order status</p>
          <div className="space-y-3">
            {(stats.orderBreakdown || []).map(row => (
              <div key={row._id} className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-slate-300">{row._id || 'Unknown'}</span>
                <span className="font-semibold">{row.count}</span>
              </div>
            ))}
            {!stats.orderBreakdown?.length && (
              <p className="text-sm text-gray-400">No order data</p>
            )}
          </div>
        </div>
      </div>

      <div className="card p-5">
        <p className="text-sm font-medium text-gray-500 dark:text-slate-400 mb-4">Recent activity</p>
        <div className="space-y-3">
          {(stats.recentActivities || []).map((a, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-slate-800 last:border-0 text-sm">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">{a.title}</p>
                <p className="text-xs text-gray-400">{a.subtitle} · {new Date(a.at).toLocaleString()}</p>
              </div>
              {a.amount != null && <span className="text-primary-600 dark:text-primary-400 font-medium">{fmt(a.amount)}</span>}
              {a.type === 'product_pending' && (
                <Link to="/admin/approvals" className="text-xs text-primary-600 hover:underline">Review</Link>
              )}
            </div>
          ))}
          {!stats.recentActivities?.length && (
            <p className="text-sm text-gray-400">No recent activity</p>
          )}
        </div>
      </div>
    </div>
  )
}
