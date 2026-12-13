import { isSupabaseConfigured, supabase } from '../lib/supabase.js'
import { getStudents, registerStudentPrn } from './studentService.js'
import { getStaffByEmail } from './academicService.js'

// ==============================================================================
// TRIAL AUTHORIZED ACCOUNTS (1 Student, 1 Staff, 1 Admin)
// ==============================================================================
export const AUTHORIZED_STAFF = {
  id: 201,
  name: 'Dr. P. K. Deshmukh',
  email: 'staff@itvertex.edu',
  password: 'Staff@2026',
  department: 'Information Technology',
  designation: 'Batch Coordinator',
  role: 'staff',
}

export const AUTHORIZED_ADMIN = {
  id: 1,
  name: 'System Administrator',
  email: 'admin@itvertex.edu',
  allowedEmails: ['admin@itvertex.edu'],
  password: 'Admin@2026',
  department: 'Information Technology',
  designation: 'Head Administrator',
  role: 'admin',
}

/**
 * Async login flow (Supabase Auth fallback or portal session)
 */
export async function loginUser({ role, email, password, student, prn }) {
  const normalizedRole = (role || 'student').toLowerCase()

  if (isSupabaseConfigured() && supabase && email && password) {
    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (!authError && authData.user) {
        if (normalizedRole === 'student') {
          const { data: studentData } = await supabase
            .from('students')
            .select('*')
            .eq('email', email)
            .single()
          if (studentData) return { ...studentData, role: 'student', authId: authData.user.id }
        } else if (normalizedRole === 'staff') {
          const { data: staffData } = await supabase
            .from('staff')
            .select('*')
            .eq('email', email)
            .single()
          if (staffData) return { ...staffData, role: 'staff', authId: authData.user.id }
        }
      }
    } catch (err) {
      console.warn('Supabase Auth error, using local portal authentication:', err)
    }
  }

  return mockLogin({ role, email, password, student, prn })
}

/**
 * Synchronous portal authentication with strict verification:
 * - Student: Compulsory PRN + Password + Ban/Inactive enforcement
 * - Staff: Authenticates seeded trial staff or any active staff created by Admin
 * - Admin: Single authorized admin account
 */
export function mockLogin(credentials) {
  const normalizedRole = (credentials.role || 'student').toLowerCase()

  // ── 1. STUDENT AUTHENTICATION ──────────────────────────────────────────
  if (normalizedRole === 'student') {
    const student = credentials.student
    if (!student) {
      throw new Error('No matching student account found for that PRN.')
    }

    if (student.status === 'Banned') {
      throw new Error(
        `Your student account has been banned by your batch coordinator.${student.ban_reason ? ` Reason: ${student.ban_reason}` : ''}`
      )
    }

    if (student.status === 'Inactive') {
      throw new Error('Your student account is inactive. Please contact your batch coordinator or admin.')
    }

    const enteredPrn = String(credentials.prn || '').trim().toUpperCase()
    if (!enteredPrn) {
      throw new Error('PRN number is compulsory for student sign in.')
    }

    if (!/^[A-Z0-9_-]{4,25}$/.test(enteredPrn)) {
      throw new Error('PRN is wrong. Please enter a valid PRN number (letters & numbers, 4–25 characters).')
    }

    const otherStudent = getStudents().find((s) =>
      (String(s.prn || '').toUpperCase() === enteredPrn || String(s.default_prn || '').toUpperCase() === enteredPrn) &&
      String(s.roll_no || '').toUpperCase() !== String(student.roll_no).toUpperCase()
    )
    if (otherStudent) {
      throw new Error(`PRN is wrong. PRN "${enteredPrn}" is already registered to another student (${otherStudent.name}).`)
    }

    const registeredPrn = String(student.prn || '').trim().toUpperCase()
    const defaultPrn = String(student.default_prn || student.roll_no).toUpperCase()

    let effectivePrn = registeredPrn || defaultPrn
    if (enteredPrn === registeredPrn || enteredPrn === defaultPrn) {
      effectivePrn = enteredPrn
    } else {
      try {
        const updated = registerStudentPrn(student.roll_no, enteredPrn)
        effectivePrn = updated.prn
      } catch (err) {
        throw new Error(err.message || 'PRN validation failed.')
      }
    }

    const enteredPassword = String(credentials.password || '')
    if (!enteredPassword) {
      throw new Error('Please enter your student password.')
    }

    if (student.password && enteredPassword !== student.password) {
      throw new Error('Incorrect password. Please enter your valid student password.')
    }

    return {
      ...student,
      id: effectivePrn,
      roll_no: student.roll_no,
      prn: effectivePrn,
      name: student.name,
      role: 'student',
      department: student.department || 'Information Technology',
      year: student.year || '2nd Year',
      email: student.email || `${effectivePrn.toLowerCase()}@itvertex.edu`,
    }
  }

  // ── 2. STAFF / FACULTY AUTHENTICATION ──────────────────────────────────
  if (normalizedRole === 'staff') {
    const enteredEmail = String(credentials.email || '').trim().toLowerCase()
    const enteredPassword = String(credentials.password || '')

    if (!enteredEmail) {
      throw new Error('Please enter faculty email address.')
    }
    if (!enteredPassword) {
      throw new Error('Please enter faculty password.')
    }

    const staffAccount = getStaffByEmail(enteredEmail)
    if (!staffAccount) {
      throw new Error('Invalid staff credentials. Access is restricted to authorized staff only.')
    }
    if (staffAccount.status === 'Inactive') {
      throw new Error('This staff account has been deactivated by the administrator.')
    }

    const expectedPassword = staffAccount.password || AUTHORIZED_STAFF.password
    if (enteredPassword !== expectedPassword) {
      throw new Error('Invalid staff password. Please try again.')
    }

    return {
      ...staffAccount,
      role: 'staff',
      email: staffAccount.email,
    }
  }

  // ── 3. ADMIN AUTHENTICATION ────────────────────────────────────────────
  if (normalizedRole === 'admin') {
    const enteredEmail = String(credentials.email || '').trim().toLowerCase()
    const enteredPassword = String(credentials.password || '')

    if (!enteredEmail) {
      throw new Error('Please enter administrator email address.')
    }
    if (!enteredPassword) {
      throw new Error('Please enter administrator password.')
    }

    const isEmailValid = AUTHORIZED_ADMIN.allowedEmails.some((e) => e.toLowerCase() === enteredEmail)
    const isPasswordValid = enteredPassword === AUTHORIZED_ADMIN.password

    if (!isEmailValid || !isPasswordValid) {
      throw new Error('Invalid administrator credentials. Access is restricted to authorized administrator only.')
    }

    return {
      ...AUTHORIZED_ADMIN,
      email: enteredEmail,
    }
  }

  throw new Error('Unknown portal role requested.')
}

export function clearMockSession() {
  try {
    localStorage.removeItem('student-activity-user')
    sessionStorage.removeItem('student-activity-user')
    if (isSupabaseConfigured() && supabase) {
      supabase.auth.signOut().catch(() => {})
    }
  } catch {
    // storage catch
  }
}
