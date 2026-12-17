import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, Building2, CheckCircle2, Eye, EyeOff, GraduationCap,
  Hash, Lock, LoaderCircle, Mail, Moon, Search, ShieldCheck, Sun, User,
} from 'lucide-react'
import ITPulseLogo from '../../components/layout/ITPulseLogo.jsx'
import { useAuth } from '../../context/authContextValue.js'
import { useTheme } from '../../context/ThemeContext.jsx'
import { getStudents, searchStudents } from '../../services/studentService.js'
import { getAllStaffList } from '../../services/academicService.js'
import { createFirstTimeResetLink, requestForgotPasswordEmail } from '../../services/authService.js'
import './Login.css'

const roles = [
  { id: 'student', label: 'Student', Icon: GraduationCap },
  { id: 'staff', label: 'Staff', Icon: Building2 },
  { id: 'admin', label: 'Admin', Icon: ShieldCheck },
]

const dashboardPaths = {
  student: '/student/dashboard',
  staff: '/staff/dashboard',
  admin: '/admin/dashboard',
}

const inputClass = 'h-11 w-full rounded-xl border border-slate-200 dark:border-[#232940] bg-white dark:bg-[#141828] text-sm text-slate-900 dark:text-slate-100 outline-none transition placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-amber-400 focus:ring-4 focus:ring-amber-400/10'

export default function Login() {
  const navigate = useNavigate()
  const { login, currentUser } = useAuth()
  const { theme, toggleTheme } = useTheme()

  const [role, setRole] = useState('student')
  const [searchQuery, setSearchQuery] = useState('')
  const [studentPickerOpen, setStudentPickerOpen] = useState(false)

  const [selectedStudent, setSelectedStudent] = useState(null)
  const [prn, setPrn] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})

  // First-time real account onboarding details & email link flow
  const [firstLoginAccount, setFirstLoginAccount] = useState(null)
  const [firstName, setFirstName] = useState('')
  const [firstRollNo, setFirstRollNo] = useState('')
  const [personalEmail, setPersonalEmail] = useState('')
  const [resetResult, setResetResult] = useState(null)
  const [resetSending, setResetSending] = useState(false)
  const [resetError, setResetError] = useState('')

  // Forgot password email flow
  const [forgotOpen, setForgotOpen] = useState(false)
  const [forgotQuery, setForgotQuery] = useState('')
  const [forgotLoading, setForgotLoading] = useState(false)
  const [forgotError, setForgotError] = useState('')
  const [forgotSent, setForgotSent] = useState(null)

  const allStudents = getStudents()
  const trialStudents = allStudents.filter((s) => s.is_trial)
  const trialStaff = getAllStaffList().filter((s) => s.status === 'Active' && s.is_trial)

  const recommendations = searchQuery.trim()
    ? searchStudents(searchQuery.trim()).slice(0, 10)
    : allStudents

  if (currentUser) {
    const destination = dashboardPaths[String(currentUser.role).toLowerCase()] || '/student/dashboard'
    return <Navigate to={destination} replace />
  }

  function changeRole(nextRole) {
    if (nextRole === role) return
    setRole(nextRole)
    setErrors({})
    setSearchQuery('')
    setSelectedStudent(null)
    setPrn('')
    setEmail('')
    setPassword('')
  }

  function handleChooseStudent(person) {
    setSelectedStudent(person)
    setStudentPickerOpen(false)
    setSearchQuery('')
    const effectivePrn = person.prn || person.default_prn || person.roll_no
    setPrn(effectivePrn)
    setEmail(person.email || '')
    setPassword(person.is_trial ? (person.password || '') : '')
    setErrors({})
  }

  function handlePrnChange(val) {
    setPrn(val)
    setErrors((curr) => ({ ...curr, prn: undefined, student: undefined }))

    const clean = val.trim().toUpperCase()
    if (clean) {
      const match = allStudents.find((s) =>
        String(s.prn || '').toUpperCase() === clean ||
        String(s.default_prn || '').toUpperCase() === clean ||
        String(s.roll_no || '').toUpperCase() === clean
      )
      if (match) {
        setSelectedStudent(match)
        if (match.is_trial && !password) setPassword(match.password || '')
      } else {
        setSelectedStudent(null)
      }
    }
  }

  function autoFillStudent(student) {
    setErrors({})
    setRole('student')
    setSelectedStudent(student)
    setPrn(student.prn || student.default_prn)
    setPassword(student.password || 'Student@2026')
  }

  function autoFillStaff(staff) {
    setErrors({})
    setRole('staff')
    setSelectedStudent(null)
    setEmail(staff.email)
    setPassword(staff.password || 'Staff@2026')
  }

  function autoFillAdmin() {
    setErrors({})
    setRole('admin')
    setSelectedStudent(null)
    setEmail('admin@itvertex.edu')
    setPassword('Admin@2026')
  }

  function executeLogin(targetStudent = selectedStudent) {
    setLoading(true)
    window.setTimeout(() => {
      try {
        const user = login({
          role,
          email: email.trim(),
          password,
          prn: prn.trim(),
          student: role === 'student' ? targetStudent : null,
        })
        const destination = dashboardPaths[String(user?.role ?? role).toLowerCase()]
        if (!destination) throw new Error('Unknown role')
        navigate(destination, { replace: true })
      } catch (err) {
        setLoading(false)
        if (err?.code === 'FIRST_LOGIN_RESET_REQUIRED' && err.account) {
          setFirstLoginAccount(err.account)
          setFirstName(err.account.name || '')
          setFirstRollNo(err.account.rollNo || '')
          setPersonalEmail(err.account.personalEmail || '')
          setResetResult(null)
          setResetError('')
          return
        }
        const msg = err?.message || 'Sign in failed.'
        if (/prn/i.test(msg)) setErrors({ prn: msg })
        else if (/password/i.test(msg)) setErrors({ password: msg })
        else setErrors({ form: msg })
      }
    }, 200)
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    let effectiveStudent = selectedStudent

    if (role === 'student') {
      const cleanPrn = prn.trim().toUpperCase()
      if (!cleanPrn) {
        nextErrors.prn = 'PRN is required.'
      } else if (!/^[A-Z0-9_-]{4,25}$/.test(cleanPrn)) {
        nextErrors.prn = 'Invalid PRN.'
      }

      if (!effectiveStudent && cleanPrn) {
        effectiveStudent = allStudents.find((s) =>
          String(s.prn || '').toUpperCase() === cleanPrn ||
          String(s.default_prn || '').toUpperCase() === cleanPrn ||
          String(s.roll_no || '').toUpperCase() === cleanPrn
        )
        if (effectiveStudent) setSelectedStudent(effectiveStudent)
        else nextErrors.student = 'Student not found.'
      }

      if (!password) nextErrors.password = 'Password is required.'
    } else {
      if (!email.trim()) nextErrors.email = 'Email is required.'
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Invalid email.'
      if (!password) nextErrors.password = 'Password is required.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    executeLogin(effectiveStudent)
  }

  async function handleSendResetLink(e) {
    e.preventDefault()
    setResetError('')
    setResetSending(true)
    try {
      const result = await createFirstTimeResetLink({
        role: firstLoginAccount.role,
        identifier: firstLoginAccount.identifier,
        name: firstName,
        rollNo: firstRollNo,
        personalEmail,
      })
      setResetResult(result)
    } catch (err) {
      setResetError(err.message || 'Could not send email.')
    } finally {
      setResetSending(false)
    }
  }

  async function handleForgotPasswordSubmit(e) {
    e.preventDefault()
    setForgotError('')
    setForgotLoading(true)
    try {
      const result = await requestForgotPasswordEmail({
        role,
        identifierOrEmail: forgotQuery,
      })
      setForgotSent(result)
    } catch (err) {
      setForgotError(err.message || 'Could not send reset email.')
    } finally {
      setForgotLoading(false)
    }
  }

  function closeForgotFlow() {
    setForgotOpen(false)
    setForgotQuery('')
    setForgotError('')
    setForgotSent(null)
  }

  return (
    <main className="login-scene flex min-h-screen flex-col justify-between px-4 py-5 sm:px-6 sm:py-8">
      {/* Top Bar */}
      <div className="mx-auto flex w-full max-w-xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <ITPulseLogo size={34} className="shrink-0" />
          <span className="font-extrabold tracking-wider text-sm sm:text-base text-slate-900 dark:text-white">
            IT VERTEX
          </span>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-[#232940] bg-white dark:bg-[#121524] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-amber-400/50 transition"
        >
          {theme === 'dark' ? (
            <>
              <Sun size={14} className="text-amber-400" />
              <span className="text-[11px] text-amber-400 font-bold">Dark</span>
            </>
          ) : (
            <>
              <Moon size={14} className="text-slate-600" />
              <span className="text-[11px] text-slate-700 font-bold">Light</span>
            </>
          )}
        </button>
      </div>

      {/* Centered Responsive Card */}
      <div className="mx-auto my-6 w-full max-w-xl rounded-3xl border border-slate-200/90 dark:border-[#202538] bg-white dark:bg-[#111420] p-5 shadow-2xl shadow-slate-900/10 sm:p-8">
        {firstLoginAccount ? (
          <div className="space-y-5">
            <button
              type="button"
              onClick={() => {
                setFirstLoginAccount(null)
                setResetResult(null)
                setResetError('')
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-amber-500"
            >
              <ArrowLeft size={14} /> Back
            </button>

            <div>
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                First-Time Password Change
              </h1>
              <p className="mt-1 text-xs font-mono text-amber-600 dark:text-[#f5b544]">
                Account: {firstLoginAccount.identifier}
              </p>
            </div>

            {resetError && (
              <div role="alert" className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                {resetError}
              </div>
            )}

            {!resetResult ? (
              <form onSubmit={handleSendResetLink} className="space-y-4">
                <div>
                  <label htmlFor="first-full-name" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="first-full-name"
                      type="text"
                      required
                      placeholder="Your full name"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className={`${inputClass} pl-10 pr-4`}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="first-roll-no" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                    {firstLoginAccount.role === 'staff' ? 'Roll No / Staff ID' : 'Roll No'}{' '}
                    {firstLoginAccount.role === 'student' && <span className="text-rose-500">*</span>}
                  </label>
                  <div className="relative">
                    <Hash size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="first-roll-no"
                      type="text"
                      required={firstLoginAccount.role === 'student'}
                      placeholder={firstLoginAccount.role === 'staff' ? 'e.g. STAFF01' : 'e.g. C65'}
                      value={firstRollNo}
                      onChange={(e) => setFirstRollNo(e.target.value.toUpperCase())}
                      className={`${inputClass} pl-10 pr-4 font-mono uppercase`}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="personal-email" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                    Email <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="personal-email"
                      type="email"
                      required
                      placeholder="yourname@gmail.com"
                      value={personalEmail}
                      onChange={(e) => setPersonalEmail(e.target.value)}
                      className={`${inputClass} pl-10 pr-4`}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={resetSending}
                  className="login-submit flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white disabled:opacity-75"
                >
                  {resetSending ? <LoaderCircle size={17} className="animate-spin" /> : 'Send Email Link'}
                </button>
              </form>
            ) : (
              <div className="space-y-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 text-center">
                <CheckCircle2 size={32} className="mx-auto text-emerald-500" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                    Email sent to {resetResult.personalEmail}
                  </p>
                  <p className="text-xs font-mono text-emerald-700/90 dark:text-emerald-300/80">
                    {[resetResult.name, resetResult.rollNo].filter(Boolean).join(' • ')}
                  </p>
                  <p className="pt-1 text-xs text-slate-600 dark:text-slate-300">
                    Check your inbox and click Set Your Password to activate your account.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFirstLoginAccount(null)
                    setResetResult(null)
                    setResetError('')
                  }}
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-[#f5b544] px-5 text-xs font-bold text-[#090b10] hover:bg-[#e5a83b]"
                >
                  Back to Sign In
                </button>
              </div>
            )}
          </div>
        ) : forgotOpen ? (
          <div className="space-y-5">
            <button
              type="button"
              onClick={closeForgotFlow}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-amber-500"
            >
              <ArrowLeft size={14} /> Back
            </button>

            <div>
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Forgot Password
              </h1>
            </div>

            {forgotError && (
              <div role="alert" className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                {forgotError}
              </div>
            )}

            {!forgotSent ? (
              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                <div>
                  <label htmlFor="forgot-identifier" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                    PRN or Email <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="forgot-identifier"
                      type="text"
                      required
                      placeholder="PRN or Email"
                      value={forgotQuery}
                      onChange={(e) => setForgotQuery(e.target.value)}
                      className={`${inputClass} pl-10 pr-4`}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="login-submit flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white disabled:opacity-75"
                >
                  {forgotLoading ? <LoaderCircle size={17} className="animate-spin" /> : 'Send Reset Email'}
                </button>
              </form>
            ) : (
              <div className="space-y-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 text-center">
                <CheckCircle2 size={32} className="mx-auto text-emerald-500" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                    Reset link sent to {forgotSent.email}
                  </p>
                  <p className="pt-1 text-xs text-slate-600 dark:text-slate-300">
                    Check your inbox and click Reset Your Password to set a new password.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeForgotFlow}
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-[#f5b544] px-5 text-xs font-bold text-[#090b10] hover:bg-[#e5a83b]"
                >
                  Back to Sign In
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Sign In
            </h1>

            {/* Role Selector */}
            <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
              {roles.map(({ id, label, Icon }) => {
                const isSelected = role === id
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => changeRole(id)}
                    className={`relative flex flex-col items-center justify-center rounded-2xl border p-3 text-center transition-all ${
                      isSelected
                        ? 'border-[#f5b544] bg-amber-50/70 dark:bg-amber-400/10 text-slate-900 dark:text-white shadow-xs ring-1 ring-amber-400/40'
                        : 'border-slate-200 dark:border-[#202538] bg-white dark:bg-[#141828] text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <span className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                      isSelected ? 'bg-[#f5b544] text-[#090b10]' : 'bg-slate-100 dark:bg-[#1e2338] text-slate-500 dark:text-slate-300'
                    }`}>
                      <Icon size={17} />
                    </span>
                    <span className="mt-2 text-xs font-bold text-slate-900 dark:text-slate-100">{label}</span>
                  </button>
                )
              })}
            </div>

            {errors.form && (
              <div role="alert" className="mt-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                {errors.form}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              {role === 'student' ? (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label htmlFor="login-prn" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      PRN <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setStudentPickerOpen((prev) => !prev)}
                      className="text-xs font-semibold text-[#d99a28] dark:text-[#f5b544] hover:underline"
                    >
                      {studentPickerOpen ? 'Hide List' : `Select (${allStudents.length})`}
                    </button>
                  </div>

                  <div className="relative">
                    <Hash size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="login-prn"
                      type="text"
                      placeholder="PRN"
                      value={prn}
                      onChange={(e) => handlePrnChange(e.target.value)}
                      className={`${inputClass} pl-10 pr-4 uppercase font-mono`}
                    />
                  </div>

                  {studentPickerOpen && (
                    <div className="mt-2 rounded-2xl border border-slate-200 dark:border-[#232940] bg-slate-50 dark:bg-[#141828] p-3">
                      <div className="relative mb-2">
                        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="search"
                          placeholder="Search..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="h-8 w-full rounded-lg border border-slate-200 dark:border-[#232940] bg-white dark:bg-[#0c0e17] pl-8 pr-2 text-xs text-slate-900 dark:text-slate-100 outline-none"
                        />
                      </div>
                      <div className="max-h-40 overflow-y-auto space-y-1">
                        {recommendations.map((s) => (
                          <button
                            key={s.roll_no}
                            type="button"
                            onClick={() => handleChooseStudent(s)}
                            className="flex w-full items-center justify-between rounded-lg p-2 text-left text-xs hover:bg-white dark:hover:bg-[#1c2238] transition"
                          >
                            <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">{s.name}</span>
                            <span className="text-[10px] font-mono text-amber-500 shrink-0 ml-2">{s.prn}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {errors.prn && <p className="mt-1 text-xs font-semibold text-rose-500">{errors.prn}</p>}
                  {errors.student && <p className="mt-1 text-xs font-semibold text-rose-500">{errors.student}</p>}
                </div>
              ) : (
                <div>
                  <label htmlFor="login-email" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                    Email <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="login-email"
                      type="email"
                      placeholder={role === 'staff' ? 'staff@itvertex.edu' : 'admin@itvertex.edu'}
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        setErrors((curr) => ({ ...curr, email: undefined }))
                      }}
                      className={`${inputClass} pl-10 pr-4`}
                    />
                  </div>
                  {errors.email && <p className="mt-1 text-xs font-semibold text-rose-500">{errors.email}</p>}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="login-password" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  {role !== 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setForgotQuery(role === 'student' ? prn.trim() : email.trim())
                        setForgotError('')
                        setForgotSent(null)
                        setForgotOpen(true)
                      }}
                      className="text-xs font-semibold text-[#d99a28] dark:text-[#f5b544] hover:underline"
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      setErrors((curr) => ({ ...curr, password: undefined }))
                    }}
                    className={`${inputClass} pl-10 pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-xs font-semibold text-rose-500">{errors.password}</p>}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="login-submit flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-75"
              >
                {loading ? <LoaderCircle size={18} className="animate-spin" /> : 'Sign In'}
              </button>
            </form>

            {/* Trial Quick Fill Accounts ONLY (real accounts excluded) */}
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-[#1f2538] space-y-2.5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {trialStudents.map((s) => (
                  <button
                    key={s.prn}
                    type="button"
                    onClick={() => autoFillStudent(s)}
                    className="demo-card flex items-center justify-between rounded-xl border border-slate-200 dark:border-[#202538] bg-slate-50/70 dark:bg-[#141828] px-3 py-2 text-left"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{s.name}</p>
                      <p className="text-[10px] font-mono text-[#d99a28] dark:text-[#f5b544]">{s.prn}</p>
                    </div>
                    <span className="text-[10px] font-semibold uppercase text-slate-400 shrink-0 ml-2">Trial</span>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {trialStaff.map((st) => (
                  <button
                    key={st.email}
                    type="button"
                    onClick={() => autoFillStaff(st)}
                    className="demo-card rounded-xl border border-slate-200 dark:border-[#202538] bg-slate-50/70 dark:bg-[#141828] px-3 py-2 text-left"
                  >
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{st.name}</p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{st.email}</p>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={autoFillAdmin}
                  className="demo-card rounded-xl border border-slate-200 dark:border-[#202538] bg-slate-50/70 dark:bg-[#141828] px-3 py-2 text-left"
                >
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">Admin</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">admin@itvertex.edu</p>
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="h-2" />
    </main>
  )
}
