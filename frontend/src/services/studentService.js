import { mockCategories, mockDepartments } from '../data/mockData.js'
import { isSupabaseConfigured, supabase } from '../lib/supabase.js'

function safeSupabaseQuery(query) {
  if (!query) return
  Promise.resolve(query)
    .then(({ error } = {}) => {
      if (error) console.warn('Supabase query error:', error?.message || error)
    })
    .catch((err) => console.warn('Supabase query exception:', err))
}

const STUDENTS_KEY = 'itvertex-students-v3'
const DEPTS_KEY = 'itvertex-depts-v2'
const CATS_KEY = 'itvertex-cats-v2'

// Purge legacy demo keys
try {
  [
    'student-activity-students-v3',
    'student-activity-staff-v3',
    'itpulse-students-store-v4',
    'itpulse-students-store-v5',
    'itpulse-students-store-v6',
    'itpulse-students-store-v7',
    'itpulse-students-store-v8',
    'itpulse-students-store-v9',
    'itpulse-students-store-v10',
    'itpulse-staff-store-v6',
    'itvertex-students-v1',
    'itvertex-students-v2',
    'itvertex-depts-v1',
    'itvertex-cats-v1',
  ].forEach((k) => localStorage.removeItem(k))
} catch {
  // localStorage might be unavailable
}

// ─── Seed: 4 Trial Students + 3 Real Students (IT25OB1016, IT25OP1014, IT25NT1037) ───
const SEED_STUDENTS = [
  {
    id: '112103060',
    roll_no: 'C60',
    prn: '112103060',
    default_prn: '112103060',
    name: 'Anurag Sutar',
    email: 'student@itvertex.edu',
    password: 'Student@2026',
    department: 'Information Technology',
    year: '2nd Year',
    status: 'Active',
    ban_reason: '',
    is_trial: true,
    is_real: false,
    must_change_password: false,
  },
  {
    id: '112103061',
    roll_no: 'C61',
    prn: '112103061',
    default_prn: '112103061',
    name: 'Priya Sharma',
    email: 'student2@itvertex.edu',
    password: 'Student2@2026',
    department: 'Information Technology',
    year: '2nd Year',
    status: 'Active',
    ban_reason: '',
    is_trial: true,
    is_real: false,
    must_change_password: false,
  },
  {
    id: '112103062',
    roll_no: 'C62',
    prn: '112103062',
    default_prn: '112103062',
    name: 'Rohan Patil',
    email: 'student3@itvertex.edu',
    password: 'Student3@2026',
    department: 'Information Technology',
    year: '2nd Year',
    status: 'Active',
    ban_reason: '',
    is_trial: true,
    is_real: false,
    must_change_password: false,
  },
  {
    id: '112103063',
    roll_no: 'C63',
    prn: '112103063',
    default_prn: '112103063',
    name: 'Sneha Kulkarni',
    email: 'student4@itvertex.edu',
    password: 'Student4@2026',
    department: 'Information Technology',
    year: '3rd Year',
    status: 'Active',
    ban_reason: '',
    is_trial: true,
    is_real: false,
    must_change_password: false,
  },
  {
    id: 'IT25OB1016',
    roll_no: 'IT25OB1016',
    prn: 'IT25OB1016',
    default_prn: 'IT25OB1016',
    name: 'Student IT25OB1016',
    email: '',
    personal_email: '',
    password: 'Stu@1016',
    department: 'Information Technology',
    year: '2nd Year',
    status: 'Active',
    ban_reason: '',
    is_trial: false,
    is_real: true,
    must_change_password: true,
  },
  {
    id: 'IT25OP1014',
    roll_no: 'IT25OP1014',
    prn: 'IT25OP1014',
    default_prn: 'IT25OP1014',
    name: 'Student IT25OP1014',
    email: '',
    personal_email: '',
    password: 'Stu@1014',
    department: 'Information Technology',
    year: '2nd Year',
    status: 'Active',
    ban_reason: '',
    is_trial: false,
    is_real: true,
    must_change_password: true,
  },
  {
    id: 'IT25NT1037',
    roll_no: 'IT25NT1037',
    prn: 'IT25NT1037',
    default_prn: 'IT25NT1037',
    name: 'Student IT25NT1037',
    email: '',
    personal_email: '',
    password: 'Stu@1037',
    department: 'Information Technology',
    year: '2nd Year',
    status: 'Active',
    ban_reason: '',
    is_trial: false,
    is_real: true,
    must_change_password: true,
  },
]

function loadFromStorage(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // fallback
  }
  return [...fallback]
}

function saveToStorage(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch {
    // storage fallback
  }
}

const STUDENT_MIGRATION_KEY = 'itvertex-student-migration-20261217'
let students = loadFromStorage(STUDENTS_KEY, SEED_STUDENTS)
let studentsChanged = !localStorage.getItem(STUDENTS_KEY)
try {
  if (!localStorage.getItem(STUDENT_MIGRATION_KEY)) {
    for (const seed of SEED_STUDENTS.filter((s) => s.is_real)) {
      if (!students.some((s) => String(s.prn || s.id).toUpperCase() === seed.prn)) {
        students = [...students, seed]
        studentsChanged = true
      }
    }
    localStorage.setItem(STUDENT_MIGRATION_KEY, '1')
  }
} catch {
  // storage unavailable
}
if (studentsChanged) {
  saveToStorage(STUDENTS_KEY, students)
}
let departments = loadFromStorage(DEPTS_KEY, mockDepartments)
let categories = loadFromStorage(CATS_KEY, mockCategories)

/**
 * Synchronize with Supabase if configured
 */
export async function syncStudentServiceWithSupabase() {
  if (!isSupabaseConfigured() || !supabase) return

  try {
    const [studentsRes, deptsRes, catsRes] = await Promise.all([
      supabase.from('students').select('*').order('name'),
      supabase.from('departments').select('*').order('name'),
      supabase.from('categories').select('*').order('name'),
    ])

    if (!studentsRes.error && Array.isArray(studentsRes.data) && studentsRes.data.length > 0) {
      students = studentsRes.data
      saveToStorage(STUDENTS_KEY, students)
    }
    if (!deptsRes.error && Array.isArray(deptsRes.data) && deptsRes.data.length > 0) {
      departments = deptsRes.data.map((d) => d.name)
      saveToStorage(DEPTS_KEY, departments)
    }
    if (!catsRes.error && Array.isArray(catsRes.data) && catsRes.data.length > 0) {
      categories = catsRes.data.map((c) => c.name)
      saveToStorage(CATS_KEY, categories)
    }
  } catch (err) {
    console.warn('Could not sync student data from Supabase:', err)
  }
}

export function getStudents() {
  return [...students]
}

export function searchStudents(query = '') {
  const value = query.trim().toLowerCase()
  if (!value) return [...students]

  const startsWithFirst = []
  const startsWithWord = []
  const containsOthers = []

  students.forEach((person) => {
    const nameLower = (person.name || '').toLowerCase()
    const rollLower = (person.roll_no || '').toLowerCase()
    const prnLower = (person.prn || '').toLowerCase()
    const words = nameLower.split(/\s+/)

    if (nameLower.startsWith(value) || rollLower.startsWith(value) || prnLower.startsWith(value)) {
      startsWithFirst.push(person)
    } else if (words.some((word) => word.startsWith(value))) {
      startsWithWord.push(person)
    } else if (nameLower.includes(value) || rollLower.includes(value) || prnLower.includes(value)) {
      containsOthers.push(person)
    }
  })

  return [...startsWithFirst, ...startsWithWord, ...containsOthers]
}

export function getRecommendedStudents(query = '') {
  return searchStudents(query)
}

export function getStudentById(id) {
  if (!id) return null
  const cleanId = String(id).trim().toLowerCase()
  return students.find((student) =>
    String(student.id).toLowerCase() === cleanId ||
    String(student.roll_no || '').toLowerCase() === cleanId ||
    String(student.prn || '').toLowerCase() === cleanId ||
    String(student.email || '').toLowerCase() === cleanId
  ) ?? null
}

export function getStudentByPrn(prn) {
  return getStudentById(prn)
}

export function registerStudentPrn(rollNo, alphanumericPrn) {
  const cleanPrn = String(alphanumericPrn || '').trim().toUpperCase()
  if (!cleanPrn || cleanPrn.length < 4) {
    throw new Error('PRN must be at least 4 alphanumeric characters.')
  }

  const takenBy = students.find((s) =>
    (String(s.prn || '').toUpperCase() === cleanPrn || String(s.default_prn || '').toUpperCase() === cleanPrn) &&
    String(s.roll_no || '').toUpperCase() !== String(rollNo).toUpperCase()
  )
  if (takenBy) {
    throw new Error(`PRN is wrong. PRN "${cleanPrn}" is already registered to another student (${takenBy.name}).`)
  }

  const student = students.find((s) => String(s.roll_no).toUpperCase() === String(rollNo).toUpperCase())
  if (!student) {
    throw new Error(`Student with Roll No ${rollNo} not found.`)
  }

  student.prn = cleanPrn
  student.prn_registered = true
  saveToStorage(STUDENTS_KEY, students)

  if (isSupabaseConfigured() && supabase) {
    safeSupabaseQuery(supabase.from('students').update({ prn: cleanPrn }).eq('roll_no', rollNo))
  }

  return student
}

export function saveStudent(student) {
  const rollNo = String(student.roll_no || `C${students.length + 1}`).trim().toUpperCase()
  const prn = String(student.prn || student.default_prn || rollNo).trim().toUpperCase()
  let existingIndex = students.findIndex(
    (item) =>
      (student.id && String(item.id).toUpperCase() === String(student.id).toUpperCase()) ||
      String(item.prn || '').toUpperCase() === prn
  )
  if (existingIndex === -1 && !student.id) {
    existingIndex = students.findIndex((item) => String(item.roll_no || '').toUpperCase() === rollNo)
  }
  const exists = existingIndex !== -1

  const existing = exists ? students[existingIndex] : null
  const duplicateRollHolder = students.find(
    (item, idx) =>
      idx !== existingIndex &&
      String(item.roll_no || '').toUpperCase() === rollNo
  )
  if (duplicateRollHolder) {
    throw new Error(`Roll No "${rollNo}" is already assigned to ${duplicateRollHolder.name}.`)
  }
  const isTrial = student.is_trial !== undefined ? Boolean(student.is_trial) : Boolean(existing?.is_trial)
  const isReal = student.is_real !== undefined ? Boolean(student.is_real) : (existing ? Boolean(existing.is_real) : !isTrial)
  const mustChangePassword =
    student.must_change_password !== undefined
      ? Boolean(student.must_change_password)
      : (existing ? Boolean(existing.must_change_password) : isReal)

  const studentRecord = {
    ...student,
    id: prn,
    roll_no: rollNo,
    prn,
    default_prn: student.default_prn || prn,
    password: student.password || existing?.password || 'Student@2026',
    status: student.status || 'Active',
    ban_reason: student.status === 'Banned' ? (student.ban_reason || '') : '',
    department: student.department || 'Information Technology',
    year: student.year || '2nd Year',
    is_trial: isTrial,
    is_real: isReal,
    must_change_password: mustChangePassword,
  }

  if (exists) {
    students = students.map((item, idx) => (idx === existingIndex ? { ...item, ...studentRecord } : item))
  } else {
    students = [...students, studentRecord]
  }
  saveToStorage(STUDENTS_KEY, students)

  if (isSupabaseConfigured() && supabase) {
    if (exists) {
      safeSupabaseQuery(supabase.from('students').update(studentRecord).eq('prn', prn))
    } else {
      safeSupabaseQuery(supabase.from('students').insert([studentRecord]))
    }
  }

  return studentRecord
}

export function removeStudent(id) {
  const cleanId = String(id || '').trim().toLowerCase()
  if (!cleanId) return false
  const before = students.length
  students = students.filter((student) =>
    String(student.id).toLowerCase() !== cleanId &&
    String(student.roll_no || '').toLowerCase() !== cleanId &&
    String(student.prn || '').toLowerCase() !== cleanId &&
    String(student.email || '').toLowerCase() !== cleanId
  )
  saveToStorage(STUDENTS_KEY, students)

  if (isSupabaseConfigured() && supabase) {
    safeSupabaseQuery(supabase.from('students').delete().or(`roll_no.eq.${id},prn.eq.${id}`))
  }
  return students.length < before
}

export function addStudent(student) {
  return saveStudent(student)
}

export function updateStudent(id, updates) {
  const existing = getStudentById(id)
  if (!existing) return null
  return saveStudent({ ...existing, ...updates, id: existing.id })
}

export function banStudent(id, reason = '') {
  return updateStudent(id, { status: 'Banned', ban_reason: String(reason || '').trim() })
}

export function unbanStudent(id) {
  return updateStudent(id, { status: 'Active', ban_reason: '' })
}

export function deactivateStudent(id) {
  return updateStudent(id, { status: 'Inactive' })
}

// Re-export staff helpers from academicService / storage for compatibility
export function getStaff() {
  try {
    const raw = localStorage.getItem('itvertex-staff-accounts-v3')
    const parsed = raw ? JSON.parse(raw) : null
    if (Array.isArray(parsed) && parsed.length > 0) return parsed
  } catch {
    // ignore
  }
  return [
    {
      id: 201,
      name: 'Dr. P. K. Deshmukh',
      email: 'staff@itvertex.edu',
      department: 'Information Technology',
      designation: 'Batch Coordinator',
      role: 'staff',
      status: 'Active',
      is_trial: true,
      is_real: false,
      must_change_password: false,
    },
    {
      id: 202,
      name: 'Prof. Neha Joshi',
      email: 'staff2@itvertex.edu',
      department: 'Information Technology',
      designation: 'Batch Coordinator',
      role: 'staff',
      status: 'Active',
      is_trial: true,
      is_real: false,
      must_change_password: false,
    },
  ]
}

export function saveStaff(person) {
  const list = getStaff()
  const exists = list.some((item) => String(item.id) === String(person.id))
  const id = person.id ? Number(person.id) || person.id : Date.now()
  const record = {
    ...person,
    id,
    role: 'staff',
    status: person.status || 'Active',
    department: person.department || 'Information Technology',
    designation: person.designation || 'Batch Coordinator',
  }
  const next = exists
    ? list.map((item) => (String(item.id) === String(person.id) ? { ...item, ...record } : item))
    : [...list, record]
  saveToStorage('itvertex-staff-accounts-v3', next)
  return record
}

export function deactivateStaff(id) {
  const existing = getStaff().find((p) => String(p.id) === String(id))
  if (!existing) return null
  return saveStaff({ ...existing, status: 'Inactive' })
}

export function getDepartments() {
  return [...departments]
}

export function saveDepartment(name, previousName = '') {
  const value = String(name).trim()
  if (!value) return getDepartments()
  departments = previousName
    ? departments.map((item) => (item === previousName ? value : item))
    : departments.includes(value)
      ? departments
      : [...departments, value]
  saveToStorage(DEPTS_KEY, departments)

  if (isSupabaseConfigured() && supabase) {
    if (previousName) {
      safeSupabaseQuery(supabase.from('departments').update({ name: value }).eq('name', previousName))
    } else {
      safeSupabaseQuery(supabase.from('departments').insert([{ name: value }]))
    }
  }
  return getDepartments()
}

export function removeDepartment(name) {
  departments = departments.filter((item) => item !== name)
  saveToStorage(DEPTS_KEY, departments)

  if (isSupabaseConfigured() && supabase) {
    safeSupabaseQuery(supabase.from('departments').delete().eq('name', name))
  }
}

export function getCategories() {
  return [...categories]
}

export function saveCategory(name, previousName = '') {
  const value = String(name).trim()
  if (!value) return getCategories()
  categories = previousName
    ? categories.map((item) => (item === previousName ? value : item))
    : categories.includes(value)
      ? categories
      : [...categories, value]
  saveToStorage(CATS_KEY, categories)

  if (isSupabaseConfigured() && supabase) {
    if (previousName) {
      safeSupabaseQuery(supabase.from('categories').update({ name: value }).eq('name', previousName))
    } else {
      safeSupabaseQuery(supabase.from('categories').insert([{ name: value }]))
    }
  }
  return getCategories()
}

export function removeCategory(name) {
  categories = categories.filter((item) => item !== name)
  saveToStorage(CATS_KEY, categories)

  if (isSupabaseConfigured() && supabase) {
    safeSupabaseQuery(supabase.from('categories').delete().eq('name', name))
  }
}

export function resetAllStudentServiceData() {
  students = [...SEED_STUDENTS]
  departments = [...mockDepartments]
  categories = [...mockCategories]
  saveToStorage(STUDENTS_KEY, students)
  saveToStorage(DEPTS_KEY, departments)
  saveToStorage(CATS_KEY, categories)
}
