import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/authContextValue.js'

const dashboardPaths = {
  student: '/student/dashboard',
  staff: '/staff/dashboard',
  admin: '/admin/dashboard',
}

export default function Landing() {
  const { currentUser } = useAuth()
  if (currentUser) {
    const destination = dashboardPaths[String(currentUser.role).toLowerCase()] || '/student/dashboard'
    return <Navigate to={destination} replace />
  }
  return <Navigate to="/login" replace />
}
