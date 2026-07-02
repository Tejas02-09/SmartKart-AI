import React from 'react'
import PortalLayout from '../../components/portal/PortalLayout'

const links = [
  { to: '/seller', label: 'Dashboard', end: true },
  { to: '/seller/analytics', label: 'Analytics' },
  { to: '/seller/products', label: 'Products' },
  { to: '/seller/orders', label: 'Orders' },
  { to: '/seller/profile', label: 'Shop Profile' },
  { to: '/seller/notifications', label: 'Notifications' }
]

export default function SellerLayout({ children }) {
  return (
    <PortalLayout
      brand="Seller Hub"
      brandSub="Manage your marketplace store"
      links={links}
      backTo="/"
      backLabel="Back to Store"
    >
      {children}
    </PortalLayout>
  )
}
