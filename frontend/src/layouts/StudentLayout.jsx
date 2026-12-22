import { Outlet } from 'react-router-dom'
import AppShell from '../components/layout/AppShell.jsx'

export default function StudentLayout({ children, title = 'Student Dashboard' }) {
  return (
    <AppShell role="student" title={title}>
      {children || <Outlet />}
    </AppShell>
  )
}
