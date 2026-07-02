import React from 'react'
import PortalLayout from '../../components/portal/PortalLayout'

const links = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/approvals', label: 'Approvals' },
  { to: '/admin/products', label: 'Catalog' },
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/sellers', label: 'Sellers' },
  { to: '/admin/users', label: 'Customers' },
  { to: '/admin/coupons', label: 'Coupons' }
]

export default function AdminLayout({ children }) {
  return (
    <PortalLayout
      brand="SmartCart Admin"
      brandSub="Platform control center"
      links={links}
      backTo="/"
      backLabel="Back to Store"
    >
      {children}
    </PortalLayout>
  )
}
