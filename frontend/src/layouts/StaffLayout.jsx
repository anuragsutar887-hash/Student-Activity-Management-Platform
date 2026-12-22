import { Outlet } from 'react-router-dom'
import AppShell from '../components/layout/AppShell.jsx'

export default function StaffLayout({ children, title = 'Staff Dashboard' }) {
  return (
    <AppShell role="staff" title={title}>
      {children || <Outlet />}
    </AppShell>
  )
}
