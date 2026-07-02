import React from 'react'

const map = {
  Pending: 'portal-badge-pending',
  Approved: 'portal-badge-approved',
  Rejected: 'portal-badge-rejected',
  Active: 'portal-badge-approved',
  Blocked: 'portal-badge-rejected'
}

export default function StatusBadge({ status }) {
  const cls = map[status] || 'portal-badge-pending'
  return <span className={cls}>{status}</span>
}