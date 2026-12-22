import { Outlet } from 'react-router-dom'
import AppShell from '../components/layout/AppShell.jsx'

export default function AdminLayout({ children, title = 'Admin Dashboard' }) {
  return (
    <AppShell role="admin" title={title}>
      {children || <Outlet />}
    </AppShell>
  )
}
