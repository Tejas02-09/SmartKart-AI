import React, { useEffect, useState } from 'react'
import axios from '../../utils/axios'
import LoadingSpinner from '../../components/LoadingSpinner'
import PageHeader from '../../components/ui/PageHeader'
import RevenueChart from '../../components/ui/RevenueChart'
import SalesChart from '../../components/ui/SalesChart'
import StatCard from '../../components/ui/StatCard'

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`

export default function SellerAnalytics() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    axios.get('/seller/analytics')
      .then(r => setData(r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner label="Loading analytics..." />
  if (!data) return <div className="text-red-600 dark:text-red-400">Could not load analytics.</div>

  const ps = data.periodStats || {}

  return (
    <div className="space-y-6">
      <PageHeader title="Sales Analytics" subtitle="Performance insights for your store" />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Today" value={fmt(ps.todaySales)} sub={`${ps.todayOrders || 0} orders`} />
        <StatCard label="This Week" value={fmt(ps.weeklySales)} sub={`${ps.weeklyOrders || 0} orders`} />
        <StatCard label="This Month" value={fmt(ps.monthlyRevenue)} sub={`${ps.monthlyOrders || 0} orders`} />
        <StatCard label="Seller Rating" value={data.rating?.average || '—'} sub={`${data.rating?.count || 0} reviews`} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <SalesChart data={data.weeklyChart || []} title="Daily sales (30 days)" />
        <RevenueChart data={data.monthlySales || []} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <p className="text-sm font-medium text-muted mb-4">Top products by revenue</p>
          <table className="portal-table">
            <thead><tr><th>Product</th><th>Units</th><th>Revenue</th></tr></thead>
            <tbody>
              {(data.topProducts || []).map((t, i) => (
                <tr key={t.product?._id || i}>
                  <td className="font-medium">{t.product?.name}</td>
                  <td>{t.units}</td>
                  <td className="text-primary-600 dark:text-primary-400">{fmt(t.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data.topProducts?.length && <p className="text-sm text-muted p-4">No sales yet</p>}
        </div>
        <div className="card p-5">
          <p className="text-sm font-medium text-muted mb-4">Inventory & orders</p>
          <div className="space-y-4">
            {(data.statusCounts || []).map(s => (
              <div key={s._id}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-heading">{s._id} products</span>
                  <span className="font-semibold">{s.count}</span>
                </div>
                <div className="h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-primary-500 rounded-full" style={{ width: `${Math.min(100, s.count * 8)}%` }} />
                </div>
              </div>
            ))}
            {data.orderStats && Object.entries(data.orderStats).map(([k, v]) => (
              <div key={k} className="flex justify-between text-sm">
                <span className="text-muted">{k} orders</span>
                <span className="font-medium">{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
