import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from '../../utils/axios'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatCard from '../../components/ui/StatCard'
import PageHeader from '../../components/ui/PageHeader'
import RevenueChart from '../../components/ui/RevenueChart'
import SalesChart from '../../components/ui/SalesChart'
import StatusBadge from '../../components/ui/StatusBadge'

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`

export default function SellerDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    axios.get('/seller/dashboard')
      .then(r => setData(r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner label="Loading seller dashboard..." />
  if (!data) return <div className="text-red-600 dark:text-red-400">Could not load dashboard.</div>

  const { stats, seller, notifications = [], unreadNotifications = 0 } = data

  return (
    <div className="space-y-6">
      <PageHeader
        title={seller?.shopName || 'Seller Hub'}
        subtitle={seller?.shopDescription || 'Manage your marketplace store'}
        actions={
          <>
            <Link to="/seller/products" className="btn-primary text-sm">+ List Product</Link>
            <Link to="/seller/profile" className="btn-outline text-sm">Shop Profile</Link>
          </>
        }
      />

      {seller?.isVerified && (
        <div className="card p-3 flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800">
          <span className="font-semibold">Verified Seller</span>
          <span className="text-muted">· {seller.yearsSelling || stats.yearsSelling}+ years · {stats.rating?.average ? `${stats.rating.average}★` : 'Building reputation'}</span>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Today's Sales" value={fmt(stats.todaySales)} sub={`${stats.todayOrders || 0} orders today`} />
        <StatCard label="Weekly Sales" value={fmt(stats.weeklySales)} sub={`${stats.weeklyOrders || 0} orders this week`} />
        <StatCard label="Monthly Revenue" value={fmt(stats.monthlyRevenue)} sub={`${stats.monthlyOrders || 0} orders this month`} />
        <StatCard label="Total Revenue" value={fmt(stats.revenue)} sub={`${stats.orderCount} all-time orders`} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Pending" value={stats.pendingCount} sub="Awaiting approval" />
        <StatCard label="Approved" value={stats.approvedCount} sub="Live products" />
        <StatCard label="Rejected" value={stats.rejectedCount} sub="Needs fixes" />
        <StatCard label="Low Stock" value={stats.lowStock} sub="Below 10 units" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <SalesChart data={stats.weeklyChart || []} title="Daily sales (14 days)" />
        <RevenueChart data={stats.monthlySales || []} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-5 lg:col-span-2">
          <p className="text-sm font-medium text-muted mb-4">Recent Orders</p>
          {!stats.recentOrders?.length ? (
            <p className="text-sm text-muted">No orders yet</p>
          ) : stats.recentOrders.map(o => (
            <div key={o._id} className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-slate-700 last:border-0 text-sm">
              <div>
                <p className="font-medium text-heading">{o.user?.name || 'Customer'}</p>
                <p className="text-xs text-muted">{new Date(o.createdAt).toLocaleString()}</p>
              </div>
              <StatusBadge status={o.status} />
            </div>
          ))}
          <Link to="/seller/orders" className="text-sm text-primary-600 dark:text-primary-400 mt-3 inline-block hover:underline">View all orders</Link>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-medium text-muted">Notifications</p>
            {unreadNotifications > 0 && (
              <span className="text-xs bg-primary-600 text-white px-2 py-0.5 rounded-full">{unreadNotifications}</span>
            )}
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {notifications.length ? notifications.map(n => (
              <div key={n._id} className={`text-sm p-3 rounded-lg border ${n.read ? 'border-gray-100 dark:border-slate-700' : 'border-primary-200 dark:border-primary-800 bg-primary-50/50 dark:bg-primary-900/20'}`}>
                <p className="font-medium text-heading">{n.title}</p>
                <p className="text-muted text-xs mt-1 line-clamp-2">{n.message}</p>
              </div>
            )) : <p className="text-sm text-muted">No notifications</p>}
          </div>
          <Link to="/seller/notifications" className="text-sm text-primary-600 dark:text-primary-400 mt-3 inline-block hover:underline">View all</Link>
        </div>
      </div>

      <div className="card p-5">
        <p className="text-sm font-medium text-muted mb-4">Best Selling Products</p>
        {!stats.topProducts?.length ? (
          <p className="text-sm text-muted">No sales data yet — list products to get started</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="portal-table">
              <thead><tr><th>Product</th><th>Units</th><th>Revenue</th></tr></thead>
              <tbody>
                {stats.topProducts.map((t, i) => (
                  <tr key={t.product?._id || i}>
                    <td className="font-medium">{t.product?.name}</td>
                    <td>{t.units}</td>
                    <td className="text-primary-600 dark:text-primary-400">{fmt(t.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
