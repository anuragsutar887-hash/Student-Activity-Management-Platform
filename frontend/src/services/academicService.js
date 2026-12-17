/**
 * IT VERTEX - Academic Service
 * Manages academic batches/classes, staff assignments, class memberships, staff accounts, and audit logs.
 */
import { isSupabaseConfigured, supabase } from '../lib/supabase.js'

const CLASSES_KEY = 'itvertex-academic-classes-v2'
const ASSIGNMENTS_KEY = 'itvertex-staff-assignments-v3'
const MEMBERSHIPS_KEY = 'itvertex-class-memberships-v3'
const AUDIT_KEY = 'itvertex-audit-logs-v2'
const STAFF_ACCOUNTS_KEY = 'itvertex-staff-accounts-v3'

// Purge legacy keys
try {
  [
    'itpulse-academic-classes-v1',
    'itpulse-staff-assignments-v1',
    'itpulse-class-memberships-v1',
    'itpulse-audit-logs-v1',
    'itpulse-extra-staff-v1',
    'itvertex-academic-classes-v1',
    'itvertex-staff-assignments-v1',
    'itvertex-staff-assignments-v2',
    'itvertex-class-memberships-v1',
    'itvertex-class-memberships-v2',
    'itvertex-audit-logs-v1',
    'itvertex-staff-accounts-v1',
    'itvertex-staff-accounts-v2',
  ].forEach((k) => localStorage.removeItem(k))
} catch {
  // ignore
}

function nextId(items) {
  const max = items.reduce((m, i) => Math.max(m, Number(i.id) || 0), 0)
  return max + 1
}

function read(key, fallback) {
  try {
    const v = localStorage.getItem(key)
    const parsed = v ? JSON.parse(v) : null
    return Array.isArray(parsed) ? parsed : fallback
  } catch {
    return fallback
  }
}

function persist(key, data) {
  try { localStorage.setItem(key, JSON.stringify(data)) } catch { /* in-memory */ }
}

const SEED_CLASSES = [
  { id: 1, academic_session: '2026-27', year_level: 'FY', department: 'Information Technology', division: null, status: 'Active', created_at: new Date().toISOString() },
  { id: 2, academic_session: '2026-27', year_level: 'SY', department: 'Information Technology', division: 'C', status: 'Active', created_at: new Date().toISOString() },
  { id: 3, academic_session: '2026-27', year_level: 'TY', department: 'Information Technology', division: null, status: 'Active', created_at: new Date().toISOString() },
  { id: 4, academic_session: '2026-27', year_level: 'Final Year', department: 'Information Technology', division: null, status: 'Active', created_at: new Date().toISOString() },
]

// ─── Trial Seed: 2 Staff Accounts, 2 Batch Assignments, 4 Student Enrollments ───
const SEED_STAFF = [
  {
    id: 201,
    name: 'Dr. P. K. Deshmukh',
    email: 'staff@itvertex.edu',
    password: 'Staff@2026',
    department: 'Information Technology',
    designation: 'Batch Coordinator',
    role: 'staff',
    status: 'Active',
    is_trial: true,
    is_real: false,
    must_change_password: false,
    created_at: new Date().toISOString(),
  },
  {
    id: 202,
    name: 'Prof. Neha Joshi',
    email: 'staff2@itvertex.edu',
    password: 'Staff2@2026',
    department: 'Information Technology',
    designation: 'Batch Coordinator',
    role: 'staff',
    status: 'Active',
    is_trial: true,
    is_real: false,
    must_change_password: false,
    created_at: new Date().toISOString(),
  },
]

const SEED_ASSIGNMENTS = [
  {
    id: 1,
    staff_email: 'staff@itvertex.edu',
    staff_name: 'Dr. P. K. Deshmukh',
    class_id: 2,
    status: 'Active',
    assigned_by: 'admin@itvertex.edu',
    assigned_at: new Date().toISOString(),
    revoked_at: null,
    revoked_by: null,
    notes: 'SY IT (Div C) Coordinator',
  },
  {
    id: 2,
    staff_email: 'staff2@itvertex.edu',
    staff_name: 'Prof. Neha Joshi',
    class_id: 3,
    status: 'Active',
    assigned_by: 'admin@itvertex.edu',
    assigned_at: new Date().toISOString(),
    revoked_at: null,
    revoked_by: null,
    notes: 'TY IT Coordinator',
  },
]

const SEED_MEMBERSHIPS = [
  {
    id: 1,
    student_prn: '112103060',
    student_name: 'Anurag Sutar',
    student_email: 'student@itvertex.edu',
    class_id: 2,
    status: 'Active',
    enrolled_by: 'admin@itvertex.edu',
    enrolled_at: new Date().toISOString(),
    removed_at: null,
    removed_by: null,
    notes: '',
  },
  {
    id: 2,
    student_prn: '112103061',
    student_name: 'Priya Sharma',
    student_email: 'student2@itvertex.edu',
    class_id: 2,
    status: 'Active',
    enrolled_by: 'admin@itvertex.edu',
    enrolled_at: new Date().toISOString(),
    removed_at: null,
    removed_by: null,
    notes: '',
  },
  {
    id: 3,
    student_prn: '112103062',
    student_name: 'Rohan Patil',
    student_email: 'student3@itvertex.edu',
    class_id: 2,
    status: 'Active',
    enrolled_by: 'admin@itvertex.edu',
    enrolled_at: new Date().toISOString(),
    removed_at: null,
    removed_by: null,
    notes: '',
  },
  {
    id: 4,
    student_prn: '112103063',
    student_name: 'Sneha Kulkarni',
    student_email: 'student4@itvertex.edu',
    class_id: 3,
    status: 'Active',
    enrolled_by: 'admin@itvertex.edu',
    enrolled_at: new Date().toISOString(),
    removed_at: null,
    removed_by: null,
    notes: '',
  },
  {
    id: 5,
    student_prn: 'IT25OB1016',
    student_name: 'Student IT25OB1016',
    student_email: '',
    class_id: 2,
    status: 'Active',
    enrolled_by: 'admin@itvertex.edu',
    enrolled_at: new Date().toISOString(),
    removed_at: null,
    removed_by: null,
    notes: 'Real student account',
  },
  {
    id: 6,
    student_prn: 'IT25OP1014',
    student_name: 'Student IT25OP1014',
    student_email: '',
    class_id: 2,
    status: 'Active',
    enrolled_by: 'admin@itvertex.edu',
    enrolled_at: new Date().toISOString(),
    removed_at: null,
    removed_by: null,
    notes: 'Real student account',
  },
  {
    id: 7,
    student_prn: 'IT25NT1037',
    student_name: 'Student IT25NT1037',
    student_email: '',
    class_id: 2,
    status: 'Active',
    enrolled_by: 'admin@itvertex.edu',
    enrolled_at: new Date().toISOString(),
    removed_at: null,
    removed_by: null,
    notes: 'Real student account',
  },
]

let classStore = read(CLASSES_KEY, null)
if (!classStore) { classStore = SEED_CLASSES; persist(CLASSES_KEY, classStore) }

let staffStore = read(STAFF_ACCOUNTS_KEY, null)
if (!staffStore) { staffStore = SEED_STAFF; persist(STAFF_ACCOUNTS_KEY, staffStore) }

let assignmentStore = read(ASSIGNMENTS_KEY, null)
if (!assignmentStore) { assignmentStore = SEED_ASSIGNMENTS; persist(ASSIGNMENTS_KEY, assignmentStore) }

const MEMBERSHIP_MIGRATION_KEY = 'itvertex-membership-migration-20261217'
let membershipStore = read(MEMBERSHIPS_KEY, null)
if (!membershipStore) {
  membershipStore = SEED_MEMBERSHIPS
  persist(MEMBERSHIPS_KEY, membershipStore)
}
try {
  if (!localStorage.getItem(MEMBERSHIP_MIGRATION_KEY)) {
    let changed = false
    for (const seed of SEED_MEMBERSHIPS.filter((m) => ['IT25OP1014', 'IT25NT1037'].includes(m.student_prn))) {
      if (!membershipStore.some((m) => String(m.student_prn || '').toUpperCase() === seed.student_prn)) {
        membershipStore = [...membershipStore, { ...seed, id: nextId(membershipStore) }]
        changed = true
      }
    }
    if (changed) persist(MEMBERSHIPS_KEY, membershipStore)
    localStorage.setItem(MEMBERSHIP_MIGRATION_KEY, '1')
  }
} catch {
  // ignore
}

let auditStore = read(AUDIT_KEY, [])

// AUDIT LOG
export function addAuditLog({ actor, actorRole = null, action, targetType = null, targetId = null, targetLabel = null, details = {} }) {
  const entry = {
    id: nextId(auditStore),
    actor,
    actor_role: actorRole,
    action,
    target_type: targetType,
    target_id: String(targetId ?? ''),
    target_label: targetLabel ?? '',
    details,
    created_at: new Date().toISOString(),
  }
  auditStore = [entry, ...auditStore].slice(0, 500)
  persist(AUDIT_KEY, auditStore)
  if (isSupabaseConfigured() && supabase) {
    supabase.from('audit_logs').insert([{ actor: entry.actor, actor_role: entry.actor_role, action: entry.action, target_type: entry.target_type, target_id: entry.target_id, target_label: entry.target_label, details: entry.details }]).then(({ error }) => { if (error) console.warn('Audit sync error:', error.message) })
  }
  return entry
}

export function getAuditLogs({ limit = 200 } = {}) { return auditStore.slice(0, limit) }

// ACADEMIC CLASSES / BATCHES
export function getAcademicClasses() { return classStore.filter(c => c.status === 'Active') }
export function getAllAcademicClasses() { return [...classStore] }
export function getAcademicClassById(id) { return classStore.find(c => String(c.id) === String(id)) ?? null }

function classLabel(c) { return `${c.academic_session} - ${c.year_level} - ${c.department}${c.division ? ` (${c.division})` : ''}` }

export function createAcademicClass({ academic_session, year_level, department, division = null }, actorEmail = 'admin@itvertex.edu') {
  const exists = classStore.find(c => c.academic_session === academic_session && c.year_level === year_level && c.department === department && (c.division ?? null) === (division ?? null))
  if (exists) throw new Error(`Academic batch already exists: ${academic_session} - ${year_level} - ${department}`)
  const entry = { id: nextId(classStore), academic_session, year_level, department, division: division || null, status: 'Active', created_at: new Date().toISOString() }
  classStore = [...classStore, entry]
  persist(CLASSES_KEY, classStore)
  addAuditLog({ actor: actorEmail, actorRole: 'admin', action: 'academic_class_created', targetType: 'academic_class', targetId: entry.id, targetLabel: classLabel(entry) })
  if (isSupabaseConfigured() && supabase) { supabase.from('academic_classes').insert([{ academic_session, year_level, department, division: division || null }]).then(({ error }) => { if (error) console.warn('academic_classes sync error:', error.message) }) }
  return entry
}

export function updateAcademicClass(id, updates, actorEmail = 'admin@itvertex.edu') {
  let updated = null
  classStore = classStore.map(c => { if (String(c.id) !== String(id)) return c; updated = { ...c, ...updates }; return updated })
  if (updated) { persist(CLASSES_KEY, classStore); addAuditLog({ actor: actorEmail, actorRole: 'admin', action: 'academic_class_updated', targetType: 'academic_class', targetId: id }) }
  return updated
}

// STAFF ASSIGNMENTS
export function getStaffAssignments({ classId = null, staffEmail = null, status = 'Active' } = {}) {
  return assignmentStore.filter(a => {
    if (status && a.status !== status) return false
    if (classId != null && String(a.class_id) !== String(classId)) return false
    if (staffEmail && a.staff_email.toLowerCase() !== staffEmail.toLowerCase()) return false
    return true
  })
}
export function getAllStaffAssignments() { return [...assignmentStore] }
export function getAuthorizedClassIds(staffEmail) {
  if (!staffEmail) return []
  return assignmentStore.filter(a => a.status === 'Active' && a.staff_email.toLowerCase() === staffEmail.toLowerCase()).map(a => Number(a.class_id))
}
export function getActiveAssignmentsForClass(classId) {
  return assignmentStore.filter(a => a.status === 'Active' && String(a.class_id) === String(classId))
}

export function assignStaff({ staffEmail, staffName, classId, notes = null }, actorEmail = 'admin@itvertex.edu') {
  const existing = assignmentStore.find(a => a.status === 'Active' && a.staff_email.toLowerCase() === staffEmail.toLowerCase() && String(a.class_id) === String(classId))
  if (existing) throw new Error(`${staffName} is already assigned to this batch.`)
  const ac = getAcademicClassById(classId)
  const groupLabel = ac ? classLabel(ac) : `Batch #${classId}`
  const entry = { id: nextId(assignmentStore), staff_email: staffEmail, staff_name: staffName, class_id: Number(classId), status: 'Active', assigned_by: actorEmail, assigned_at: new Date().toISOString(), revoked_at: null, revoked_by: null, notes: notes || null }
  assignmentStore = [...assignmentStore, entry]
  persist(ASSIGNMENTS_KEY, assignmentStore)
  addAuditLog({ actor: actorEmail, actorRole: 'admin', action: 'staff_assigned', targetType: 'staff_assignment', targetId: entry.id, targetLabel: `${staffName} -> ${groupLabel}`, details: { staffEmail, classId, groupLabel } })
  if (isSupabaseConfigured() && supabase) { supabase.from('staff_assignments').insert([{ staff_email: staffEmail, staff_name: staffName, class_id: Number(classId), assigned_by: actorEmail, notes: notes || null }]).then(({ error }) => { if (error) console.warn('staff_assignments sync error:', error.message) }) }
  return entry
}

export function revokeStaffAssignment(assignmentId, actorEmail = 'admin@itvertex.edu') {
  let revoked = null
  assignmentStore = assignmentStore.map(a => { if (String(a.id) !== String(assignmentId)) return a; revoked = { ...a, status: 'Revoked', revoked_at: new Date().toISOString(), revoked_by: actorEmail }; return revoked })
  if (revoked) {
    persist(ASSIGNMENTS_KEY, assignmentStore)
    const ac = getAcademicClassById(revoked.class_id)
    const groupLabel = ac ? classLabel(ac) : `Batch #${revoked.class_id}`
    addAuditLog({ actor: actorEmail, actorRole: 'admin', action: 'staff_assignment_revoked', targetType: 'staff_assignment', targetId: assignmentId, targetLabel: `${revoked.staff_name} <- ${groupLabel}`, details: { staffEmail: revoked.staff_email, classId: revoked.class_id } })
    if (isSupabaseConfigured() && supabase) { supabase.from('staff_assignments').update({ status: 'Revoked', revoked_at: revoked.revoked_at, revoked_by: actorEmail }).eq('id', assignmentId).then(({ error }) => { if (error) console.warn('revoke sync error:', error.message) }) }
  }
  return revoked
}

export function reassignStaff({ classId, newStaffEmail, newStaffName, notes = null }, actorEmail = 'admin@itvertex.edu') {
  const activeForClass = assignmentStore.filter(a => a.status === 'Active' && String(a.class_id) === String(classId))
  for (const a of activeForClass) {
    if (a.staff_email.toLowerCase() === newStaffEmail.toLowerCase()) {
      throw new Error(`${newStaffName} already holds active access to this batch.`)
    }
  }
  for (const a of activeForClass) {
    revokeStaffAssignment(a.id, actorEmail)
  }
  const created = assignStaff({ staffEmail: newStaffEmail, staffName: newStaffName, classId, notes }, actorEmail)
  addAuditLog({
    actor: actorEmail,
    actorRole: 'admin',
    action: 'staff_access_switched',
    targetType: 'academic_class',
    targetId: String(classId),
    targetLabel: `Batch #${classId} access switched to ${newStaffName}`,
    details: { classId, previousStaff: activeForClass.map(a => a.staff_email), newStaffEmail },
  })
  return created
}

// CLASS MEMBERSHIPS
export function getClassMemberships({ classId = null, studentPrn = null, status = 'Active' } = {}) {
  return membershipStore.filter(m => {
    if (status && m.status !== status) return false
    if (classId != null && String(m.class_id) !== String(classId)) return false
    if (studentPrn && m.student_prn.toLowerCase() !== studentPrn.toLowerCase()) return false
    return true
  })
}

export function enrollStudent({ studentPrn, studentName, studentEmail = null, classId, notes = null }, actorEmail = 'admin@itvertex.edu', actorRole = 'admin') {
  const existing = membershipStore.find(m => m.status === 'Active' && m.student_prn.toLowerCase() === studentPrn.toLowerCase() && String(m.class_id) === String(classId))
  if (existing) throw new Error(`${studentName} is already enrolled in this batch.`)
  const ac = getAcademicClassById(classId)
  const groupLabel = ac ? classLabel(ac) : `Batch #${classId}`
  const entry = { id: nextId(membershipStore), student_prn: studentPrn, student_name: studentName, student_email: studentEmail || null, class_id: Number(classId), status: 'Active', enrolled_by: actorEmail, enrolled_at: new Date().toISOString(), removed_at: null, removed_by: null, notes: notes || null }
  membershipStore = [...membershipStore, entry]
  persist(MEMBERSHIPS_KEY, membershipStore)
  addAuditLog({ actor: actorEmail, actorRole, action: 'student_enrolled', targetType: 'class_membership', targetId: entry.id, targetLabel: `${studentName} (${studentPrn}) -> ${groupLabel}`, details: { studentPrn, classId, groupLabel } })
  if (isSupabaseConfigured() && supabase) { supabase.from('class_memberships').insert([{ student_prn: studentPrn, student_name: studentName, student_email: studentEmail, class_id: Number(classId), enrolled_by: actorEmail, notes: notes || null }]).then(({ error }) => { if (error) console.warn('membership enroll sync error:', error.message) }) }
  return entry
}

export function removeStudentFromClass(membershipId, actorEmail = 'admin@itvertex.edu', actorRole = 'admin') {
  let removed = null
  membershipStore = membershipStore.map(m => { if (String(m.id) !== String(membershipId)) return m; removed = { ...m, status: 'Removed', removed_at: new Date().toISOString(), removed_by: actorEmail }; return removed })
  if (removed) {
    persist(MEMBERSHIPS_KEY, membershipStore)
    addAuditLog({ actor: actorEmail, actorRole, action: 'student_removed_from_class', targetType: 'class_membership', targetId: membershipId, targetLabel: `${removed.student_name} removed from batch #${removed.class_id}`, details: { studentPrn: removed.student_prn, classId: removed.class_id } })
    if (isSupabaseConfigured() && supabase) { supabase.from('class_memberships').update({ status: 'Removed', removed_at: removed.removed_at, removed_by: actorEmail }).eq('id', membershipId).then(({ error }) => { if (error) console.warn('remove membership sync error:', error.message) }) }
  }
  return removed
}

export function removeStudentFromAllClasses(studentIdentifiers = [], actorEmail = 'admin@itvertex.edu') {
  const ids = (Array.isArray(studentIdentifiers) ? studentIdentifiers : [studentIdentifiers])
    .map(v => String(v || '').trim().toLowerCase())
    .filter(Boolean)
  if (!ids.length) return
  let changed = false
  membershipStore = membershipStore.map(m => {
    if (m.status !== 'Active') return m
    const prn = String(m.student_prn || '').toLowerCase()
    const email = String(m.student_email || '').toLowerCase()
    if (ids.includes(prn) || ids.includes(email)) {
      changed = true
      return { ...m, status: 'Removed', removed_at: new Date().toISOString(), removed_by: actorEmail }
    }
    return m
  })
  if (changed) persist(MEMBERSHIPS_KEY, membershipStore)
}

export function updateStudentMembershipProfile({ studentPrn, studentName, studentEmail = null }) {
  if (!studentPrn) return false
  const cleanPrn = String(studentPrn).trim().toLowerCase()
  let changed = false
  membershipStore = membershipStore.map((m) => {
    if (String(m.student_prn || '').toLowerCase() !== cleanPrn) return m
    changed = true
    return {
      ...m,
      student_name: studentName || m.student_name,
      student_email: studentEmail || m.student_email,
    }
  })
  if (changed) persist(MEMBERSHIPS_KEY, membershipStore)
  return changed
}

export function getStudentClasses(studentPrn) {
  if (!studentPrn) return []
  const active = membershipStore.filter(m => m.status === 'Active' && m.student_prn.toLowerCase() === String(studentPrn).toLowerCase())
  return active.map(m => getAcademicClassById(m.class_id)).filter(Boolean)
}

export function isStaffAuthorizedForStudent(staffEmail, studentIdentifiers) {
  const authorizedClassIds = getAuthorizedClassIds(staffEmail)
  if (!authorizedClassIds.length) return false
  const ids = (Array.isArray(studentIdentifiers) ? studentIdentifiers : [studentIdentifiers])
    .map(v => String(v || '').trim().toLowerCase())
    .filter(Boolean)
  if (!ids.length) return false
  const studentMemberships = membershipStore.filter(m =>
    m.status === 'Active' &&
    (ids.includes(String(m.student_prn || '').toLowerCase()) || ids.includes(String(m.student_email || '').toLowerCase()))
  )
  return studentMemberships.some(m => authorizedClassIds.includes(Number(m.class_id)))
}

export function getStudentsForStaff(staffEmail) {
  const authorizedClassIds = getAuthorizedClassIds(staffEmail)
  if (!authorizedClassIds.length) return []
  return membershipStore.filter(m => m.status === 'Active' && authorizedClassIds.includes(Number(m.class_id)))
}

// STAFF ACCOUNTS MANAGEMENT
export function getExtraStaff() { return [...staffStore] }

export function addExtraStaff({ name, email, password = 'Staff@2026', department = 'Information Technology', designation = 'Batch Coordinator' }, actorEmail = 'admin@itvertex.edu') {
  const cleanEmail = String(email || '').trim().toLowerCase()
  if (staffStore.find(s => s.email.toLowerCase() === cleanEmail)) {
    throw new Error(`Staff member with email ${cleanEmail} already exists.`)
  }
  const entry = {
    id: nextId(staffStore),
    name: name.trim(),
    email: cleanEmail,
    password: password || 'Staff@2026',
    department,
    designation,
    role: 'staff',
    status: 'Active',
    is_trial: false,
    is_real: true,
    must_change_password: true,
    created_at: new Date().toISOString(),
  }
  staffStore = [...staffStore, entry]
  persist(STAFF_ACCOUNTS_KEY, staffStore)
  addAuditLog({ actor: actorEmail, actorRole: 'admin', action: 'staff_account_created', targetType: 'staff', targetId: entry.id, targetLabel: `${entry.name} (${cleanEmail})` })
  return entry
}

export function updateExtraStaff(id, updates, actorEmail = 'admin@itvertex.edu') {
  let updated = null
  staffStore = staffStore.map(s => {
    if (String(s.id) !== String(id)) return s
    updated = { ...s, ...updates }
    return updated
  })
  persist(STAFF_ACCOUNTS_KEY, staffStore)
  if (updated) addAuditLog({ actor: actorEmail, actorRole: 'admin', action: 'staff_account_updated', targetType: 'staff', targetId: id, targetLabel: updated.name })
  return updated
}

export function deactivateExtraStaff(id, actorEmail = 'admin@itvertex.edu') {
  return updateExtraStaff(id, { status: 'Inactive' }, actorEmail)
}

export function activateExtraStaff(id, actorEmail = 'admin@itvertex.edu') {
  return updateExtraStaff(id, { status: 'Active' }, actorEmail)
}

export function getAllStaffList() {
  return [...staffStore]
}

export function getStaffByEmail(email) {
  if (!email) return null
  const clean = String(email).trim().toLowerCase()
  return staffStore.find(s => s.email.toLowerCase() === clean) ?? null
}
