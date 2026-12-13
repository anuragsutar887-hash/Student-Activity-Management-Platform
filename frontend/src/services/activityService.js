import { isSupabaseConfigured, supabase } from '../lib/supabase.js'

const storageKey = 'itvertex-activities-v1'
const legacyKeys = [
  'student-activity-mock-activities-v3',
  'student-activity-mock-activities-v2',
  'itpulse-activities-store-v4',
  'itpulse-activities-store-v5',
  'itpulse-activities-store-v6',
  'itpulse-activities-store-v7',
  'itpulse-activities-store-v8',
  'itpulse-activities-store-v9',
  'itpulse-activities-store-v10',
  'itpulse-activities-store-v11',
]

try {
  legacyKeys.forEach((key) => localStorage.removeItem(key))
} catch {
  // localStorage might be unavailable
}

export const PREVIOUS_ACTIVITIES = []

function readStoredActivities() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (Array.isArray(stored)) return stored
  } catch {
    // ignore
  }
  return [...PREVIOUS_ACTIVITIES]
}

let activityStore = readStoredActivities()

function persistActivities() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(activityStore))
  } catch {
    /* In-memory store remains available */
  }
}

if (!localStorage.getItem(storageKey)) {
  persistActivities()
}

function sortNewestFirst(activities) {
  return [...activities].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
}

export function isStaffSubmitted(activity) {
  if (!activity) return false
  return (
    String(activity.submitter_role || '').toLowerCase() === 'staff' ||
    String(activity.student_role || '').toLowerCase() === 'staff' ||
    String(activity.approval_authority || '').toLowerCase() === 'admin'
  )
}

export function getApprovingAuthority(activity) {
  return isStaffSubmitted(activity) ? 'admin' : 'staff'
}

/**
 * Certificate Visibility Rule:
 * A certificate is ONLY visible after it has been approved ('Verified') by its approving authority.
 * Until approved, no one can see it outside the designated approving authority's verification queue.
 */
export function canViewCertificate(activity, viewerUser, { inReviewQueue = false, isAuthorizedBatchStaff = false } = {}) {
  if (!activity) return false
  if (activity.status === 'Verified') return true
  if (!inReviewQueue || !viewerUser) return false

  const viewerRole = String(viewerUser.role || '').toLowerCase()
  const authority = getApprovingAuthority(activity)
  if (authority === 'admin') {
    return viewerRole === 'admin'
  }
  return viewerRole === 'staff' && isAuthorizedBatchStaff
}

/**
 * Sync activities with Supabase if configured
 */
export async function syncActivitiesFromSupabase() {
  if (!isSupabaseConfigured() || !supabase) return activityStore

  try {
    const { data, error } = await supabase
      .from('activities')
      .select('*')
      .order('date', { ascending: false })

    if (!error && Array.isArray(data) && data.length > 0) {
      activityStore = data.map((dbItem) => {
        const local = activityStore.find((loc) => String(loc.id) === String(dbItem.id))
        return { ...dbItem, certificate_data: dbItem.certificate_data || local?.certificate_data || '' }
      })
      persistActivities()
      return activityStore
    }
    if (error) {
      console.warn('Could not fetch activities from Supabase:', error.message)
    }
  } catch (err) {
    console.warn('Supabase activities fetch exception:', err)
  }
  return activityStore
}

export function getAllActivities() {
  return sortNewestFirst(activityStore)
}

export function getActivities() {
  return getAllActivities()
}

export function getActivityById(id) {
  return activityStore.find((activity) => String(activity.id) === String(id)) ?? null
}

export function getPendingActivities() {
  return sortNewestFirst(activityStore.filter((activity) => activity.status === 'Pending'))
}

export function getVerifiedActivities() {
  return sortNewestFirst(activityStore.filter((activity) => activity.status === 'Verified'))
}

export function getRejectedActivities() {
  return sortNewestFirst(activityStore.filter((activity) => activity.status === 'Rejected'))
}

export function getRecentApprovedActivities() {
  return getVerifiedActivities()
}

export function getRecentApprovedActivitiesForStudent() {
  return getVerifiedActivities()
}

export function getActivitiesForStudent(studentId) {
  if (!studentId) return []
  const ids = Array.isArray(studentId) ? studentId : [studentId]
  const cleanIds = ids.map((id) => String(id || '').trim().toLowerCase()).filter(Boolean)
  if (!cleanIds.length) return []
  return sortNewestFirst(
    activityStore.filter((activity) => {
      const actPrn = String(activity.prn || '').trim().toLowerCase()
      const actRoll = String(activity.roll_no || '').trim().toLowerCase()
      const actStudentId = String(activity.student_id || '').trim().toLowerCase()
      return cleanIds.some((id) => actPrn === id || actRoll === id || actStudentId === id)
    })
  )
}

export function getActivitiesByStaffEmail(staffEmail) {
  if (!staffEmail) return []
  const clean = String(staffEmail).trim().toLowerCase()
  return sortNewestFirst(
    activityStore.filter(
      (activity) =>
        isStaffSubmitted(activity) &&
        (String(activity.submitted_by_email || '').toLowerCase() === clean ||
          String(activity.student_email || '').toLowerCase() === clean)
    )
  )
}

export function createActivity(activity) {
  const newId = Date.now()
  const submitterRole = String(activity.submitter_role || 'student').toLowerCase()
  const prn = String(activity.prn || activity.roll_no || activity.student_id || '').toUpperCase()
  const roll = String(activity.roll_no || activity.prn || '').toUpperCase()

  const created = {
    ...activity,
    id: activity.id || newId,
    prn,
    roll_no: roll,
    student_id: prn || activity.student_id || '',
    submitter_role: submitterRole,
    approval_authority: activity.approval_authority || (submitterRole === 'staff' ? 'admin' : 'staff'),
    submitted_at: activity.submitted_at || new Date().toISOString().slice(0, 10),
    status: activity.status || 'Pending',
    verification_history: activity.verification_history || [],
  }

  activityStore = [created, ...activityStore]
  persistActivities()

  if (isSupabaseConfigured() && supabase) {
    const { certificate_data: _cd, ...supabasePayload } = created

    supabase
      .from('activities')
      .insert([supabasePayload])
      .select()
      .then(({ data, error }) => {
        if (!error && data?.[0]) {
          const assigned = data[0]
          activityStore = activityStore.map((item) => (item.id === newId ? { ...item, ...assigned, certificate_data: item.certificate_data || assigned.certificate_data } : item))
          persistActivities()
        } else if (error) {
          console.warn('Supabase createActivity error:', error.message)
        }
      })
      .catch((err) => console.warn('Supabase createActivity exception:', err))
  }

  return created
}

export function updateActivity(id, updates) {
  let updated = null
  activityStore = activityStore.map((activity) => {
    if (String(activity.id) !== String(id)) return activity
    updated = { ...activity, ...updates }
    return updated
  })

  if (updated) {
    persistActivities()

    if (isSupabaseConfigured() && supabase) {
      const { certificate_data: _cd, ...supabaseUpdates } = updates

      supabase
        .from('activities')
        .update(supabaseUpdates)
        .eq('id', id)
        .then(({ error }) => {
          if (error) console.warn('Supabase updateActivity error:', error.message)
        })
        .catch((err) => console.warn('Supabase updateActivity exception:', err))
    }
  }

  return updated
}

export function deleteActivity(id) {
  const before = activityStore.length
  activityStore = activityStore.filter((activity) => String(activity.id) !== String(id))
  if (activityStore.length < before) {
    persistActivities()

    if (isSupabaseConfigured() && supabase) {
      supabase
        .from('activities')
        .delete()
        .eq('id', id)
        .then(({ error }) => {
          if (error) console.warn('Supabase deleteActivity error:', error.message)
        })
        .catch((err) => console.warn('Supabase deleteActivity exception:', err))
    }
  }
  return activityStore.length < before
}

export function deleteActivitiesByStudent(studentIdentifiers = []) {
  const ids = (Array.isArray(studentIdentifiers) ? studentIdentifiers : [studentIdentifiers])
    .map((v) => String(v || '').trim().toLowerCase())
    .filter(Boolean)
  if (!ids.length) return 0
  const before = activityStore.length
  activityStore = activityStore.filter((activity) => {
    const actPrn = String(activity.prn || '').trim().toLowerCase()
    const actRoll = String(activity.roll_no || '').trim().toLowerCase()
    const actStudentId = String(activity.student_id || '').trim().toLowerCase()
    return !ids.some((id) => actPrn === id || actRoll === id || actStudentId === id)
  })
  if (activityStore.length < before) persistActivities()
  return before - activityStore.length
}

export function updateActivityStatus(id, status, remarks = '') {
  return updateActivity(id, { status, remarks })
}

export function verifyActivity(id, verifiedBy = 'Dr. P. K. Deshmukh', criteriaList = []) {
  const activity = getActivityById(id)
  if (!activity) return null
  const changedAt = new Date().toISOString()
  return updateActivity(id, {
    status: 'Verified',
    remarks: '',
    rejection_reason: '',
    verified_by: verifiedBy,
    verified_at: changedAt.slice(0, 10),
    rejected_by: '',
    rejected_at: '',
    criteria_checked: Array.isArray(criteriaList) ? criteriaList : [],
    verification_history: [
      ...(activity.verification_history || []),
      { status: 'Verified', actor: verifiedBy, criteria: criteriaList, at: changedAt },
    ],
  })
}

export function rejectActivity(id, reason, rejectedBy = 'Dr. P. K. Deshmukh', criteriaList = []) {
  const rejectionReason = String(reason ?? '').trim()
  if (!rejectionReason) return null
  const activity = getActivityById(id)
  if (!activity) return null
  const changedAt = new Date().toISOString()
  return updateActivity(id, {
    status: 'Rejected',
    remarks: rejectionReason,
    rejection_reason: rejectionReason,
    rejected_by: rejectedBy,
    rejected_at: changedAt.slice(0, 10),
    criteria_checked: Array.isArray(criteriaList) ? criteriaList : [],
    verification_history: [
      ...(activity.verification_history || []),
      { status: 'Rejected', actor: rejectedBy, reason: rejectionReason, criteria: criteriaList, at: changedAt },
    ],
  })
}

export function resetActivities() {
  activityStore = []
  persistActivities()
  return activityStore
}

/**
 * Returns ONLY approved ('Verified') certificate/document records by default.
 * Unapproved certificates remain hidden across document repositories.
 */
export function getDocuments({ onlyVerified = true } = {}) {
  return activityStore
    .filter((activity) => !onlyVerified || activity.status === 'Verified')
    .map((activity) => {
      const fileName = activity.certificate || ''
      if (!fileName) return null
      return {
        id: `document-${activity.id}`,
        activityId: activity.id,
        studentId: activity.prn || activity.roll_no || activity.student_id,
        rollNo: activity.roll_no || '',
        prn: activity.prn || '',
        studentName: activity.student_name,
        activityName: activity.name,
        category: activity.category,
        level: activity.level,
        submitterRole: getApprovingAuthority(activity) === 'admin' ? 'Staff' : 'Student',
        fileName,
        fileUrl: activity.certificate_url || activity.certificate_data || '',
        type: fileName.split('.').pop()?.toUpperCase() || 'FILE',
        uploadedAt: activity.submitted_at || activity.date,
        status: activity.status,
      }
    })
    .filter(Boolean)
}

export const getMockDocuments = getDocuments
