import { isSupabaseConfigured, supabase } from '../lib/supabase.js'
import { getStudentById, getStudents, registerStudentPrn, updateStudent } from './studentService.js'
import {
  addAuditLog,
  getStaffByEmail,
  updateExtraStaff,
  updateStudentMembershipProfile,
} from './academicService.js'

const RESET_TOKENS_KEY = 'itvertex-reset-tokens-v1'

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
  is_trial: true,
  is_real: false,
  must_change_password: false,
}

function readTokens() {
  try {
    const raw = localStorage.getItem(RESET_TOKENS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveTokens(list) {
  try {
    localStorage.setItem(RESET_TOKENS_KEY, JSON.stringify(list))
  } catch {
    // ignore
  }
}

function generateToken() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID().replaceAll('-', '')
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`
}

const EXPIRY_LABEL = '30 minutes'

function buildOriginUrl() {
  return typeof window !== 'undefined' ? window.location.origin : 'https://itvertex.vercel.app'
}

async function dispatchPortalEmail({
  type,
  to,
  userName,
  userEmail,
  actionUrl,
  expiryTime = EXPIRY_LABEL,
  platformUrl = buildOriginUrl(),
}) {
  const response = await fetch('/api/send-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type,
      to,
      user_name: userName,
      user_email: userEmail || to,
      action_url: actionUrl,
      expiry_time: expiryTime,
      platform_url: platformUrl,
    }),
  })

  const rawText = await response.text()
  let payload
  try {
    payload = rawText ? JSON.parse(rawText) : {}
  } catch {
    payload = {}
  }

  if (!response.ok || !payload.sent) {
    throw new Error(payload?.error || 'Could not send email. Please check email server configuration.')
  }
  return payload
}

/**
 * Generates a one-time password setup link for a real account on first login and sends it by email.
 */
export async function createFirstTimeResetLink({ role, identifier, name, rollNo, personalEmail }) {
  const cleanName = String(name || '').trim()
  if (cleanName.length < 2) {
    throw new Error('Enter your full name.')
  }

  const cleanRoll = String(rollNo || '').trim().toUpperCase()
  const cleanEmail = String(personalEmail || '').trim().toLowerCase()
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Enter a valid email address.')
  }

  const normalizedRole = String(role || 'student').toLowerCase()
  if (normalizedRole === 'student') {
    if (!cleanRoll) {
      throw new Error('Enter your roll number.')
    }
    const student = getStudentById(identifier)
    if (!student) throw new Error('Student account not found.')
    updateStudent(student.prn, {
      name: cleanName,
      roll_no: cleanRoll,
      personal_email: cleanEmail,
      email: cleanEmail,
    })
    updateStudentMembershipProfile({
      studentPrn: student.prn,
      studentName: cleanName,
      studentEmail: cleanEmail,
    })
  } else if (normalizedRole === 'staff') {
    const staff = getStaffByEmail(identifier)
    if (!staff) throw new Error('Staff account not found.')
    updateExtraStaff(staff.id, {
      name: cleanName,
      roll_no: cleanRoll || staff.roll_no || '',
      personal_email: cleanEmail,
    }, cleanEmail)
  } else {
    throw new Error('Unsupported role for password reset.')
  }

  const token = generateToken()
  const existing = readTokens().filter((t) => !(t.role === normalizedRole && String(t.identifier).toLowerCase() === String(identifier).toLowerCase() && !t.used))
  const record = {
    token,
    purpose: 'first_setup',
    role: normalizedRole,
    identifier: String(identifier),
    name: cleanName,
    rollNo: cleanRoll,
    personalEmail: cleanEmail,
    createdAt: Date.now(),
    expiresAt: Date.now() + 30 * 60 * 1000,
    used: false,
  }
  saveTokens([record, ...existing].slice(0, 50))

  const origin = buildOriginUrl()
  const resetUrl = `${origin}/reset-password?token=${token}`

  try {
    await dispatchPortalEmail({
      type: 'first_setup',
      to: cleanEmail,
      userName: cleanName,
      userEmail: cleanEmail,
      actionUrl: resetUrl,
      expiryTime: EXPIRY_LABEL,
      platformUrl: origin,
    })
  } catch (err) {
    saveTokens(readTokens().filter((t) => t.token !== token))
    throw err
  }

  addAuditLog({
    actor: String(identifier),
    actorRole: normalizedRole,
    action: 'password_reset_link_created',
    targetType: normalizedRole,
    targetId: String(identifier),
    targetLabel: `First-login profile saved (${cleanName}${cleanRoll ? `, ${cleanRoll}` : ''}) & email sent to ${cleanEmail}`,
  })

  return {
    name: cleanName,
    rollNo: cleanRoll,
    personalEmail: cleanEmail,
    sent: true,
  }
}

/**
 * Generates a one-time forgot-password link for an existing student/staff account and sends it by email.
 */
export async function requestForgotPasswordEmail({ role = 'student', identifierOrEmail }) {
  const query = String(identifierOrEmail || '').trim()
  if (!query) {
    throw new Error('Enter your PRN or email address.')
  }

  const normalizedRole = String(role || 'student').toLowerCase()
  if (normalizedRole === 'admin') {
    throw new Error('Forgot password via email is supported for student and staff accounts.')
  }

  const lowerQuery = query.toLowerCase()
  let targetAccount = null
  let accountRole = normalizedRole

  if (normalizedRole === 'student' || !lowerQuery.includes('@')) {
    const matchedStudent = getStudents().find((s) =>
      String(s.prn || '').toLowerCase() === lowerQuery ||
      String(s.default_prn || '').toLowerCase() === lowerQuery ||
      String(s.roll_no || '').toLowerCase() === lowerQuery ||
      String(s.personal_email || '').toLowerCase() === lowerQuery ||
      String(s.email || '').toLowerCase() === lowerQuery
    )
    if (matchedStudent) {
      targetAccount = matchedStudent
      accountRole = 'student'
    }
  }

  if (!targetAccount) {
    const matchedStaff = getStaffByEmail(lowerQuery)
    if (matchedStaff) {
      targetAccount = matchedStaff
      accountRole = 'staff'
    }
  }

  if (!targetAccount) {
    throw new Error('No matching account found for that PRN or email.')
  }

  if (accountRole === 'student' && !targetAccount.is_trial && targetAccount.is_real && targetAccount.must_change_password && !targetAccount.personal_email && !targetAccount.email) {
    throw new Error('Complete first-time sign in first to register your name, roll no, and email.')
  }

  const recipientEmail = String(targetAccount.personal_email || targetAccount.email || '').trim().toLowerCase()
  if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
    throw new Error('No valid email is linked to this account.')
  }

  const identifier = accountRole === 'student'
    ? String(targetAccount.prn || targetAccount.roll_no || targetAccount.id)
    : String(targetAccount.email)
  const displayName = String(targetAccount.name || identifier).trim()
  const rollNo = accountRole === 'student' ? String(targetAccount.roll_no || '') : ''

  const token = generateToken()
  const existing = readTokens().filter((t) => !(t.role === accountRole && String(t.identifier).toLowerCase() === identifier.toLowerCase() && !t.used))
  const record = {
    token,
    purpose: 'forgot_password',
    role: accountRole,
    identifier,
    name: displayName,
    rollNo,
    personalEmail: recipientEmail,
    createdAt: Date.now(),
    expiresAt: Date.now() + 30 * 60 * 1000,
    used: false,
  }
  saveTokens([record, ...existing].slice(0, 50))

  const origin = buildOriginUrl()
  const resetUrl = `${origin}/reset-password?token=${token}`

  try {
    await dispatchPortalEmail({
      type: 'forgot_password',
      to: recipientEmail,
      userName: displayName,
      userEmail: recipientEmail,
      actionUrl: resetUrl,
      expiryTime: EXPIRY_LABEL,
      platformUrl: origin,
    })
  } catch (err) {
    saveTokens(readTokens().filter((t) => t.token !== token))
    throw err
  }

  addAuditLog({
    actor: recipientEmail,
    actorRole: accountRole,
    action: 'forgot_password_email_sent',
    targetType: accountRole,
    targetId: identifier,
    targetLabel: `Password reset email sent to ${recipientEmail}`,
  })

  return {
    email: recipientEmail,
    name: displayName,
    identifier,
    sent: true,
  }
}

export function validateResetToken(token) {
  const cleanToken = String(token || '').trim()
  if (!cleanToken) throw new Error('Invalid or missing reset token.')
  const record = readTokens().find((t) => t.token === cleanToken)
  if (!record) throw new Error('Invalid password reset link.')
  if (record.used) throw new Error('This password reset link has already been used.')
  if (Date.now() > record.expiresAt) throw new Error('This password reset link has expired.')
  return record
}

export function completeFirstTimePasswordReset({ token, newPassword }) {
  const record = validateResetToken(token)
  const cleanPass = String(newPassword || '')
  if (cleanPass.length < 6) {
    throw new Error('Password must be at least 6 characters.')
  }

  if (record.role === 'student') {
    const student = getStudentById(record.identifier)
    if (!student) throw new Error('Student account not found.')
    updateStudent(student.prn, {
      name: record.name || student.name,
      roll_no: record.rollNo || student.roll_no,
      password: cleanPass,
      must_change_password: false,
      first_login_completed: true,
      personal_email: record.personalEmail,
      email: record.personalEmail || student.email,
    })
  } else if (record.role === 'staff') {
    const staff = getStaffByEmail(record.identifier)
    if (!staff) throw new Error('Staff account not found.')
    updateExtraStaff(staff.id, {
      name: record.name || staff.name,
      roll_no: record.rollNo || staff.roll_no || '',
      password: cleanPass,
      must_change_password: false,
      first_login_completed: true,
      personal_email: record.personalEmail,
    }, record.personalEmail)
  }

  const nextTokens = readTokens().map((t) => (t.token === record.token ? { ...t, used: true } : t))
  saveTokens(nextTokens)

  addAuditLog({
    actor: record.personalEmail,
    actorRole: record.role,
    action: record.purpose === 'forgot_password' ? 'forgot_password_reset' : 'first_time_password_changed',
    targetType: record.role,
    targetId: record.identifier,
    targetLabel: `${record.identifier} updated password via email link`,
  })

  return record
}

/**
 * Async login flow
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
 * Synchronous portal authentication with strict verification + first-time reset check for real accounts.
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

    let effectivePrn
    if (enteredPrn === registeredPrn || enteredPrn === defaultPrn) {
      effectivePrn = enteredPrn
    } else {
      try {
        const updated = registerStudentPrn(student.roll_no, enteredPrn)
        effectivePrn = updated.prn
      } catch (err) {
        throw new Error(err.message || 'PRN validation failed.', { cause: err })
      }
    }

    const enteredPassword = String(credentials.password || '')
    if (!enteredPassword) {
      throw new Error('Please enter your student password.')
    }

    if (student.password && enteredPassword !== student.password) {
      throw new Error('Incorrect password. Please enter your valid student password.')
    }

    // Real account first-time login gate
    if (!student.is_trial && student.is_real && student.must_change_password) {
      const hasPlaceholderName = !student.name || String(student.name).trim().toUpperCase() === `STUDENT ${effectivePrn}`
      const hasPlaceholderRoll = !student.roll_no || String(student.roll_no).trim().toUpperCase() === effectivePrn
      const err = new Error('First-time login requires profile details and email verification to change your password.')
      err.code = 'FIRST_LOGIN_RESET_REQUIRED'
      err.account = {
        role: 'student',
        identifier: effectivePrn,
        name: hasPlaceholderName ? '' : student.name,
        rollNo: hasPlaceholderRoll ? '' : student.roll_no,
        personalEmail: student.personal_email || '',
      }
      throw err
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
      email: student.personal_email || student.email || `${effectivePrn.toLowerCase()}@itvertex.edu`,
    }
  }

  // ── 2. STAFF / FACULTY AUTHENTICATION ──────────────────────────────────
  if (normalizedRole === 'staff') {
    const enteredEmail = String(credentials.email || '').trim().toLowerCase()
    const enteredPassword = String(credentials.password || '')

    if (!enteredEmail) throw new Error('Please enter faculty email address.')
    if (!enteredPassword) throw new Error('Please enter faculty password.')

    const staffAccount = getStaffByEmail(enteredEmail)
    if (!staffAccount) throw new Error('Invalid staff credentials. Access is restricted to authorized staff only.')
    if (staffAccount.status === 'Inactive') throw new Error('This staff account has been deactivated by the administrator.')

    const expectedPassword = staffAccount.password || AUTHORIZED_STAFF.password
    if (enteredPassword !== expectedPassword) throw new Error('Invalid staff password. Please try again.')

    if (!staffAccount.is_trial && staffAccount.is_real && staffAccount.must_change_password) {
      const err = new Error('First-time login requires profile details and email verification to change your password.')
      err.code = 'FIRST_LOGIN_RESET_REQUIRED'
      err.account = {
        role: 'staff',
        identifier: staffAccount.email,
        name: staffAccount.name || '',
        rollNo: staffAccount.roll_no || '',
        personalEmail: staffAccount.personal_email || '',
      }
      throw err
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

    if (!enteredEmail) throw new Error('Please enter administrator email address.')
    if (!enteredPassword) throw new Error('Please enter administrator password.')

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
