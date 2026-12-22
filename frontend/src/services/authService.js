import { isSupabaseConfigured, supabase } from '../lib/supabase.js'
import { getStudentById, getStudents, registerStudentPrn, saveStudent, updateStudent } from './studentService.js'
import {
  addAuditLog,
  addExtraStaff,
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
  const configured = String(import.meta.env.VITE_PUBLIC_APP_URL || '').trim().replace(/\/+$/, '')
  if (configured && /^https?:\/\/.+/.test(configured)) {
    return configured
  }
  return typeof window !== 'undefined' ? window.location.origin : 'https://itvertex.vercel.app'
}

function decodeSignedTokenJti(token) {
  try {
    const parts = String(token || '').split('.')
    if (parts.length !== 2 || !parts[0]) return ''
    const base64 = parts[0].replaceAll('-', '+').replaceAll('_', '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const parsed = JSON.parse(atob(padded))
    return String(parsed?.jti || '')
  } catch {
    return ''
  }
}

function markTokenUsedLocally(token, record = null) {
  const cleanToken = String(token || '').trim()
  const jti = record?.jti || decodeSignedTokenJti(cleanToken)
  const current = readTokens()
  let found = false
  const next = current.map((t) => {
    if (t.token === cleanToken || (jti && t.jti && t.jti === jti)) {
      found = true
      return { ...t, used: true }
    }
    return t
  })
  if (!found && cleanToken) {
    next.unshift({
      ...(record || {}),
      token: cleanToken,
      jti,
      used: true,
    })
  }
  saveTokens(next.slice(0, 50))
}

async function dispatchPortalEmail({
  type,
  to,
  userName,
  userEmail,
  actionUrl,
  expiryTime = EXPIRY_LABEL,
  platformUrl = buildOriginUrl(),
  resetPayload = null,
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
      reset_payload: resetPayload,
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
  let accountDepartment = 'Information Technology'
  let accountYear = '2nd Year'
  let accountDesignation = ''

  if (normalizedRole === 'student') {
    if (!cleanRoll) {
      throw new Error('Enter your roll number.')
    }
    const student = getStudentById(identifier)
    if (!student) throw new Error('Student account not found.')
    accountDepartment = student.department || accountDepartment
    accountYear = student.year || accountYear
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
    accountDepartment = staff.department || accountDepartment
    accountDesignation = staff.designation || ''
    updateExtraStaff(staff.id, {
      name: cleanName,
      roll_no: cleanRoll || staff.roll_no || '',
      personal_email: cleanEmail,
    }, cleanEmail)
  } else {
    throw new Error('Unsupported role for password reset.')
  }

  const localToken = generateToken()
  const existing = readTokens().filter((t) => !(t.role === normalizedRole && String(t.identifier).toLowerCase() === String(identifier).toLowerCase() && !t.used))
  const record = {
    token: localToken,
    purpose: 'first_setup',
    role: normalizedRole,
    identifier: String(identifier),
    name: cleanName,
    rollNo: cleanRoll,
    personalEmail: cleanEmail,
    department: accountDepartment,
    year: accountYear,
    designation: accountDesignation,
    createdAt: Date.now(),
    expiresAt: Date.now() + 30 * 60 * 1000,
    used: false,
  }
  saveTokens([record, ...existing].slice(0, 50))

  const origin = buildOriginUrl()
  const resetUrl = `${origin}/reset-password?token=${localToken}`

  try {
    const sentPayload = await dispatchPortalEmail({
      type: 'first_setup',
      to: cleanEmail,
      userName: cleanName,
      userEmail: cleanEmail,
      actionUrl: resetUrl,
      expiryTime: EXPIRY_LABEL,
      platformUrl: origin,
      resetPayload: {
        purpose: 'first_setup',
        role: normalizedRole,
        identifier: String(identifier),
        name: cleanName,
        rollNo: cleanRoll,
        personalEmail: cleanEmail,
        department: accountDepartment,
        year: accountYear,
        designation: accountDesignation,
      },
    })
    if (sentPayload?.token) {
      const signedRecord = {
        ...record,
        token: sentPayload.token,
        jti: decodeSignedTokenJti(sentPayload.token),
      }
      saveTokens([signedRecord, ...existing].slice(0, 50))
    }
  } catch (err) {
    saveTokens(readTokens().filter((t) => t.token !== localToken))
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

  const localToken = generateToken()
  const existing = readTokens().filter((t) => !(t.role === accountRole && String(t.identifier).toLowerCase() === identifier.toLowerCase() && !t.used))
  const accountDepartment = String(targetAccount.department || 'Information Technology')
  const accountYear = accountRole === 'student' ? String(targetAccount.year || '2nd Year') : ''
  const accountDesignation = accountRole === 'staff' ? String(targetAccount.designation || '') : ''
  const record = {
    token: localToken,
    purpose: 'forgot_password',
    role: accountRole,
    identifier,
    name: displayName,
    rollNo,
    personalEmail: recipientEmail,
    department: accountDepartment,
    year: accountYear,
    designation: accountDesignation,
    createdAt: Date.now(),
    expiresAt: Date.now() + 30 * 60 * 1000,
    used: false,
  }
  saveTokens([record, ...existing].slice(0, 50))

  const origin = buildOriginUrl()
  const resetUrl = `${origin}/reset-password?token=${localToken}`

  try {
    const sentPayload = await dispatchPortalEmail({
      type: 'forgot_password',
      to: recipientEmail,
      userName: displayName,
      userEmail: recipientEmail,
      actionUrl: resetUrl,
      expiryTime: EXPIRY_LABEL,
      platformUrl: origin,
      resetPayload: {
        purpose: 'forgot_password',
        role: accountRole,
        identifier,
        name: displayName,
        rollNo,
        personalEmail: recipientEmail,
        department: accountDepartment,
        year: accountYear,
        designation: accountDesignation,
      },
    })
    if (sentPayload?.token) {
      const signedRecord = {
        ...record,
        token: sentPayload.token,
        jti: decodeSignedTokenJti(sentPayload.token),
      }
      saveTokens([signedRecord, ...existing].slice(0, 50))
    }
  } catch (err) {
    saveTokens(readTokens().filter((t) => t.token !== localToken))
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
  const jti = decodeSignedTokenJti(cleanToken)
  const record = readTokens().find((t) => t.token === cleanToken || (jti && t.jti && t.jti === jti))
  if (!record) throw new Error('Invalid password reset link.')
  if (record.used) throw new Error('This password reset link has already been used.')
  if (Date.now() > record.expiresAt) throw new Error('This password reset link has expired.')
  return record
}

export async function validateResetTokenAsync(token) {
  const cleanToken = String(token || '').trim()
  if (!cleanToken) throw new Error('Invalid or missing reset token.')

  const jti = decodeSignedTokenJti(cleanToken)
  const localMatch = readTokens().find((t) => t.token === cleanToken || (jti && t.jti && t.jti === jti))
  if (localMatch?.used) {
    throw new Error('This password reset link has already been used.')
  }

  const response = await fetch('/api/reset-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'verify', token: cleanToken }),
  }).catch(() => null)

  if (response && response.status !== 404) {
    const payload = await response.json().catch(() => ({}))
    if (response.ok && payload?.valid && payload.record) {
      return payload.record
    }
    throw new Error(payload?.error || 'Invalid password reset link.')
  }

  return validateResetToken(cleanToken)
}

export function applyPasswordResetToLocalStore(record, newPassword) {
  const cleanPass = String(newPassword || '')
  if (!record || !record.identifier || cleanPass.length < 6) return null

  if (record.role === 'student') {
    const student = getStudentById(record.identifier)
    if (student) {
      updateStudent(student.prn, {
        name: record.name || student.name,
        roll_no: record.rollNo || student.roll_no,
        password: cleanPass,
        must_change_password: false,
        first_login_completed: true,
        personal_email: record.personalEmail || student.personal_email,
        email: record.personalEmail || student.email,
      })
    } else {
      saveStudent({
        id: record.identifier,
        prn: record.identifier,
        default_prn: record.identifier,
        roll_no: record.rollNo || record.identifier,
        name: record.name || `Student ${record.identifier}`,
        email: record.personalEmail || '',
        personal_email: record.personalEmail || '',
        password: cleanPass,
        department: record.department || 'Information Technology',
        year: record.year || '2nd Year',
        status: 'Active',
        is_trial: false,
        is_real: true,
        must_change_password: false,
        first_login_completed: true,
      })
    }
    updateStudentMembershipProfile({
      studentPrn: record.identifier,
      studentName: record.name,
      studentEmail: record.personalEmail,
    })
  } else if (record.role === 'staff') {
    const staff = getStaffByEmail(record.identifier)
    if (staff) {
      updateExtraStaff(staff.id, {
        name: record.name || staff.name,
        roll_no: record.rollNo || staff.roll_no || '',
        password: cleanPass,
        must_change_password: false,
        first_login_completed: true,
        personal_email: record.personalEmail || staff.personal_email,
      }, record.personalEmail || staff.email)
    } else {
      const created = addExtraStaff({
        name: record.name || record.identifier,
        email: record.identifier,
        password: cleanPass,
        department: record.department || 'Information Technology',
        designation: record.designation || 'Batch Coordinator',
      }, record.personalEmail || record.identifier)
      updateExtraStaff(created.id, {
        roll_no: record.rollNo || '',
        must_change_password: false,
        first_login_completed: true,
        personal_email: record.personalEmail || '',
      }, record.personalEmail || record.identifier)
    }
  }

  return record
}

export function completeFirstTimePasswordReset({ token, newPassword }) {
  const record = validateResetToken(token)
  const cleanPass = String(newPassword || '')
  if (cleanPass.length < 6) {
    throw new Error('Password must be at least 6 characters.')
  }

  applyPasswordResetToLocalStore(record, cleanPass)
  markTokenUsedLocally(token, record)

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

export async function completePasswordResetAsync({ token, newPassword }) {
  const cleanToken = String(token || '').trim()
  const cleanPass = String(newPassword || '')
  if (cleanPass.length < 6) {
    throw new Error('Password must be at least 6 characters.')
  }

  let record = null
  let handledByServer = false

  const response = await fetch('/api/reset-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'complete', token: cleanToken, newPassword: cleanPass }),
  }).catch(() => null)

  if (response && response.status !== 404) {
    const payload = await response.json().catch(() => ({}))
    if (!response.ok || !payload?.completed || !payload.record) {
      throw new Error(payload?.error || 'Could not update password.')
    }
    record = payload.record
    handledByServer = true
  }

  if (!handledByServer) {
    record = validateResetToken(cleanToken)
  }

  applyPasswordResetToLocalStore(record, cleanPass)
  markTokenUsedLocally(cleanToken, record)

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

export async function syncCrossDeviceResetIfNeeded({ role, identifier, password }) {
  try {
    const response = await fetch('/api/reset-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verify-credential', role, identifier, password }),
    })
    if (!response.ok) return false
    const payload = await response.json().catch(() => ({}))
    if (payload?.matched && payload.record) {
      applyPasswordResetToLocalStore(payload.record, password)
      return true
    }
  } catch {
    // ignore when offline or API unavailable
  }
  return false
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
