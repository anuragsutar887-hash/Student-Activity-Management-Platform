import { useMemo, useState } from 'react'
import { AuthContext } from './authContextValue.js'
import { clearMockSession, mockLogin } from '../services/authService.js'
import { getStudentById } from '../services/studentService.js'

const storageKey = 'student-activity-user'

function readStoredUser() {
  try {
    const value = localStorage.getItem(storageKey)
    if (!value) return null
    const u = JSON.parse(value)
    if (u && String(u.role).toLowerCase() === 'student') {
      const liveStudent = getStudentById(u.prn || u.roll_no || u.id)
      if (!liveStudent || liveStudent.status === 'Banned' || liveStudent.status === 'Inactive') {
        localStorage.removeItem(storageKey)
        return null
      }
      return { ...liveStudent, role: 'student' }
    }
    return u
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(readStoredUser)

  function login(credentials) {
    const user = mockLogin(credentials)
    setCurrentUser(user)
    try {
      // Always persist to localStorage — session stays until explicit logout
      localStorage.setItem(storageKey, JSON.stringify(user))
      sessionStorage.removeItem(storageKey)
    } catch {
      // In-memory fallback when storage is unavailable
    }
    return user
  }

  function updateUser(updates) {
    setCurrentUser((prev) => {
      if (!prev) return null
      const next = { ...prev, ...updates }
      try {
        localStorage.setItem(storageKey, JSON.stringify(next))
      } catch (err) {
        void err
      }
      return next
    })
  }

  function logout() {
    setCurrentUser(null)
    clearMockSession()
  }

  const value = useMemo(() => ({
    currentUser,
    role: currentUser?.role ?? null,
    selectedStudent: currentUser?.role === 'student' ? currentUser : null,
    login,
    updateUser,
    logout,
    getCurrentUser: () => currentUser,
  }), [currentUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
