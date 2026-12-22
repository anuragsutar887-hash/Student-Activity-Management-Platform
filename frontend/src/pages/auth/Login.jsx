import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  ChartNoAxesCombined,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  GraduationCap,
  Hash,
  LoaderCircle,
  Lock,
  Mail,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react'
import ITPulseLogo from '../../components/layout/ITPulseLogo.jsx'
import { useAuth } from '../../context/authContextValue.js'
import { getStudentById, getStudents, searchStudents } from '../../services/studentService.js'
import { getAllStaffList } from '../../services/academicService.js'
import {
  createFirstTimeResetLink,
  requestForgotPasswordEmail,
  syncCrossDeviceResetIfNeeded,
} from '../../services/authService.js'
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

const FEATURES = [
  {
    icon: ClipboardCheck,
    title: 'Structured Activity Verification',
    desc: 'Submit event proofs and certificates for faculty review and transparent approval tracking.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Access Control',
    desc: 'Dedicated dashboards scoped to students, assigned faculty coordinators, and administrators.',
  },
  {
    icon: ChartNoAxesCombined,
    title: 'Department Analytics & Reports',
    desc: 'Generate real-time participation summaries and export records for academic reviews.',
  },
]

const inputClass =
  'h-[42px] w-full rounded-[8px] border border-[#E2E8F0] bg-white text-[14px] text-[#142B4A] outline-none transition placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:ring-3 focus:ring-[#2563EB]/12'

export default function Login() {
  const navigate = useNavigate()
  const { login, currentUser } = useAuth()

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
      const match = allStudents.find(
        (s) =>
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
    window.setTimeout(async () => {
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
        const isRetryableAuth =
          err?.code === 'FIRST_LOGIN_RESET_REQUIRED' ||
          /incorrect password|invalid staff password/i.test(err?.message || '')

        if (isRetryableAuth && role !== 'admin') {
          const idForSync = role === 'student' ? (targetStudent?.prn || prn.trim()) : email.trim()
          const synced = await syncCrossDeviceResetIfNeeded({
            role,
            identifier: idForSync,
            password,
          })
          if (synced) {
            try {
              const refreshedStudent = role === 'student' ? getStudentById(idForSync) : null
              const user = login({
                role,
                email: email.trim(),
                password,
                prn: prn.trim(),
                student: role === 'student' ? (refreshedStudent || targetStudent) : null,
              })
              const destination = dashboardPaths[String(user?.role ?? role).toLowerCase()]
              if (destination) {
                navigate(destination, { replace: true })
                return
              }
            } catch {
              // fall through to standard error handling
            }
          }
        }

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
        nextErrors.prn = 'Enter a valid PRN.'
      }

      if (!effectiveStudent && cleanPrn) {
        effectiveStudent = allStudents.find(
          (s) =>
            String(s.prn || '').toUpperCase() === cleanPrn ||
            String(s.default_prn || '').toUpperCase() === cleanPrn ||
            String(s.roll_no || '').toUpperCase() === cleanPrn
        )
        if (effectiveStudent) setSelectedStudent(effectiveStudent)
        else nextErrors.student = 'Student record not found.'
      }

      if (!password) nextErrors.password = 'Password is required.'
    } else {
      if (!email.trim()) nextErrors.email = 'Email address is required.'
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Enter a valid email address.'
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
    <div className="login-scene grid min-h-screen grid-cols-1 lg:grid-cols-12">
      {/* Left Brand Panel (Desktop) */}
      <section className="login-brand-panel hidden lg:col-span-5 lg:flex lg:flex-col lg:justify-between p-10 xl:p-12 text-white">
        <div className="flex items-center gap-3">
          <ITPulseLogo size={42} variant="dark" />
          <div>
            <span className="block font-heading text-[20px] font-bold tracking-tight text-white leading-tight">
              ITVERTEX
            </span>
            <span className="block text-[12px] font-medium text-[#94A3B8]">
              Department of Information Technology
            </span>
          </div>
        </div>

        <div className="max-w-md space-y-6">
          <div>
            <span className="inline-flex items-center rounded-full bg-[#2563EB]/20 border border-[#2563EB]/30 px-3 py-1 text-[12px] font-semibold text-[#DBEAFE]">
              Academic Activity Platform
            </span>
            <h1 className="mt-4 font-heading text-[32px] xl:text-[36px] font-bold leading-[1.2] tracking-tight text-white">
              Student Activity &amp; Achievement Management
            </h1>
            <p className="mt-3 text-[14px] leading-relaxed text-[#CBD5E1]">
              A unified workspace for students to submit co-curricular achievements, faculty to verify proofs, and administrators to track department participation.
            </p>
          </div>

          <div className="space-y-4 pt-2">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-white/[0.08] border border-white/10 text-[#60A5FA]">
                  <Icon size={19} />
                </span>
                <div>
                  <h2 className="font-heading text-[14px] font-semibold text-white">{title}</h2>
                  <p className="mt-0.5 text-[13px] text-[#94A3B8] leading-snug">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-[12px] text-[#94A3B8]">
          &copy; {new Date().getFullYear()} ITVERTEX &bull; Academic Technology Portal
        </p>
      </section>

      {/* Right Authentication Panel */}
      <main className="flex flex-col items-center justify-center px-4 py-8 sm:px-8 lg:col-span-7">
        {/* Mobile Brand Header */}
        <div className="mb-6 flex items-center gap-2.5 lg:hidden">
          <ITPulseLogo size={36} variant="light" />
          <div>
            <span className="block font-heading text-[17px] font-bold tracking-tight text-[#142B4A] leading-tight">
              ITVERTEX
            </span>
            <span className="block text-[11px] font-medium text-[#64748B]">
              Student Activity &amp; Achievement Platform
            </span>
          </div>
        </div>

        <div className="w-full max-w-[460px] rounded-[16px] border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-[0_2px_12px_rgba(20,43,74,0.05)]">
          {firstLoginAccount ? (
            <div className="space-y-5">
              <button
                type="button"
                onClick={() => {
                  setFirstLoginAccount(null)
                  setResetResult(null)
                  setResetError('')
                }}
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#64748B] hover:text-[#2563EB] cursor-pointer"
              >
                <ArrowLeft size={15} /> Back to Sign In
              </button>

              <div>
                <h1 className="font-heading text-[24px] font-bold tracking-tight text-[#142B4A]">
                  First-Time Password Setup
                </h1>
                <p className="mt-1 text-[13px] text-[#64748B]">
                  Activate account <span className="font-mono font-semibold text-[#2563EB]">{firstLoginAccount.identifier}</span> by receiving a secure setup link.
                </p>
              </div>

              {resetError && (
                <div role="alert" className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] font-medium text-[#DC2626]">
                  {resetError}
                </div>
              )}

              {!resetResult ? (
                <form onSubmit={handleSendResetLink} className="space-y-4">
                  <div>
                    <label htmlFor="first-full-name" className="saas-label">
                      Full Name <span className="text-[#DC2626]">*</span>
                    </label>
                    <div className="relative">
                      <User size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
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
                    <label htmlFor="first-roll-no" className="saas-label">
                      {firstLoginAccount.role === 'staff' ? 'Roll No / Staff ID' : 'Roll Number'}{' '}
                      {firstLoginAccount.role === 'student' && <span className="text-[#DC2626]">*</span>}
                    </label>
                    <div className="relative">
                      <Hash size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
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
                    <label htmlFor="personal-email" className="saas-label">
                      Email Address <span className="text-[#DC2626]">*</span>
                    </label>
                    <div className="relative">
                      <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                      <input
                        id="personal-email"
                        type="email"
                        required
                        placeholder="yourname@example.com"
                        value={personalEmail}
                        onChange={(e) => setPersonalEmail(e.target.value)}
                        className={`${inputClass} pl-10 pr-4`}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={resetSending}
                    className="login-submit flex h-[42px] w-full items-center justify-center gap-2 text-[14px] font-semibold disabled:opacity-70 cursor-pointer"
                  >
                    {resetSending ? <LoaderCircle size={17} className="animate-spin" /> : 'Send Setup Link'}
                  </button>
                </form>
              ) : (
                <div className="space-y-4 rounded-[12px] border border-[#0F9D8A]/30 bg-[#ECFDF5] p-5 text-center">
                  <CheckCircle2 size={32} className="mx-auto text-[#0F9D8A]" />
                  <div className="space-y-1">
                    <p className="text-[14px] font-semibold text-[#142B4A]">
                      Email sent to {resetResult.personalEmail}
                    </p>
                    <p className="text-[12px] font-mono text-[#0F9D8A]">
                      {[resetResult.name, resetResult.rollNo].filter(Boolean).join(' • ')}
                    </p>
                    <p className="pt-1 text-[13px] text-[#64748B]">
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
                    className="inline-flex h-10 items-center justify-center rounded-[8px] bg-[#2563EB] px-5 text-[14px] font-semibold text-white hover:bg-[#1D4ED8] cursor-pointer"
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
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#64748B] hover:text-[#2563EB] cursor-pointer"
              >
                <ArrowLeft size={15} /> Back to Sign In
              </button>

              <div>
                <h1 className="font-heading text-[24px] font-bold tracking-tight text-[#142B4A]">
                  Forgot Password
                </h1>
                <p className="mt-1 text-[13px] text-[#64748B]">
                  Enter your PRN or registered email address to receive a password reset link.
                </p>
              </div>

              {forgotError && (
                <div role="alert" className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] font-medium text-[#DC2626]">
                  {forgotError}
                </div>
              )}

              {!forgotSent ? (
                <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="forgot-identifier" className="saas-label">
                      PRN or Email Address <span className="text-[#DC2626]">*</span>
                    </label>
                    <div className="relative">
                      <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                      <input
                        id="forgot-identifier"
                        type="text"
                        required
                        placeholder="Enter PRN or Email"
                        value={forgotQuery}
                        onChange={(e) => setForgotQuery(e.target.value)}
                        className={`${inputClass} pl-10 pr-4`}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="login-submit flex h-[42px] w-full items-center justify-center gap-2 text-[14px] font-semibold disabled:opacity-70 cursor-pointer"
                  >
                    {forgotLoading ? <LoaderCircle size={17} className="animate-spin" /> : 'Send Reset Email'}
                  </button>
                </form>
              ) : (
                <div className="space-y-4 rounded-[12px] border border-[#0F9D8A]/30 bg-[#ECFDF5] p-5 text-center">
                  <CheckCircle2 size={32} className="mx-auto text-[#0F9D8A]" />
                  <div className="space-y-1">
                    <p className="text-[14px] font-semibold text-[#142B4A]">
                      Reset link sent to {forgotSent.email}
                    </p>
                    <p className="pt-1 text-[13px] text-[#64748B]">
                      Check your inbox and click Reset Your Password to choose a new password.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={closeForgotFlow}
                    className="inline-flex h-10 items-center justify-center rounded-[8px] bg-[#2563EB] px-5 text-[14px] font-semibold text-white hover:bg-[#1D4ED8] cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <div>
                <h1 className="font-heading text-[26px] font-bold tracking-tight text-[#142B4A]">
                  Welcome back
                </h1>
                <p className="mt-1 text-[14px] text-[#64748B]">
                  Select your role and sign in to your ITVERTEX account.
                </p>
              </div>

              {/* Role Selector */}
              <div className="mt-6 grid grid-cols-3 gap-2 rounded-[10px] bg-[#F1F5F9] p-1">
                {roles.map(({ id, label, Icon }) => {
                  const isSelected = role === id
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => changeRole(id)}
                      className={`flex h-10 items-center justify-center gap-2 rounded-[8px] text-[13px] font-semibold transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-white text-[#2563EB] shadow-[0_1px_4px_rgba(20,43,74,0.08)]'
                          : 'text-[#64748B] hover:text-[#142B4A]'
                      }`}
                    >
                      <Icon size={16} />
                      <span>{label}</span>
                    </button>
                  )
                })}
              </div>

              {errors.form && (
                <div role="alert" className="mt-4 rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] font-medium text-[#DC2626]">
                  {errors.form}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
                {role === 'student' ? (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label htmlFor="login-prn" className="text-[13px] font-semibold text-[#142B4A]">
                        PRN Number <span className="text-[#DC2626]">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setStudentPickerOpen((prev) => !prev)}
                        className="text-[12px] font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        {studentPickerOpen ? 'Hide directory' : `Browse list (${allStudents.length})`}
                      </button>
                    </div>

                    <div className="relative">
                      <Hash size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                      <input
                        id="login-prn"
                        type="text"
                        placeholder="Enter your PRN"
                        value={prn}
                        onChange={(e) => handlePrnChange(e.target.value)}
                        className={`${inputClass} pl-10 pr-4 uppercase font-mono`}
                      />
                    </div>

                    {studentPickerOpen && (
                      <div className="mt-2 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                        <div className="relative mb-2">
                          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                          <input
                            type="search"
                            placeholder="Search student name or PRN..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="h-9 w-full rounded-[6px] border border-[#E2E8F0] bg-white pl-8 pr-2.5 text-[13px] text-[#142B4A] outline-none focus:border-[#2563EB]"
                          />
                        </div>
                        <div className="max-h-44 overflow-y-auto space-y-1">
                          {recommendations.map((s) => (
                            <button
                              key={s.roll_no}
                              type="button"
                              onClick={() => handleChooseStudent(s)}
                              className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-2 text-left text-[13px] transition hover:bg-white hover:shadow-xs cursor-pointer"
                            >
                              <span className="truncate font-medium text-[#142B4A]">{s.name}</span>
                              <span className="ml-2 shrink-0 font-mono text-[11px] font-semibold text-[#2563EB]">
                                {s.prn}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {errors.prn && <p className="mt-1.5 text-[12px] font-medium text-[#DC2626]">{errors.prn}</p>}
                    {errors.student && <p className="mt-1.5 text-[12px] font-medium text-[#DC2626]">{errors.student}</p>}
                  </div>
                ) : (
                  <div>
                    <label htmlFor="login-email" className="saas-label">
                      Email Address <span className="text-[#DC2626]">*</span>
                    </label>
                    <div className="relative">
                      <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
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
                    {errors.email && <p className="mt-1.5 text-[12px] font-medium text-[#DC2626]">{errors.email}</p>}
                  </div>
                )}

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label htmlFor="login-password" className="text-[13px] font-semibold text-[#142B4A]">
                      Password <span className="text-[#DC2626]">*</span>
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
                        className="text-[12px] font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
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
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#94A3B8] hover:text-[#142B4A] cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {errors.password && <p className="mt-1.5 text-[12px] font-medium text-[#DC2626]">{errors.password}</p>}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="login-submit flex h-[42px] w-full items-center justify-center gap-2 text-[14px] font-semibold disabled:opacity-70 cursor-pointer"
                >
                  {loading ? <LoaderCircle size={18} className="animate-spin" /> : 'Sign In'}
                </button>
              </form>

              {/* Quick-fill Staff & Admin Trial Accounts */}
              <div className="mt-6 border-t border-[#E2E8F0] pt-5">
                <p className="mb-2.5 text-[12px] font-medium text-[#64748B]">
                  Quick access accounts
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {trialStaff.map((st) => (
                    <button
                      key={st.email}
                      type="button"
                      onClick={() => autoFillStaff(st)}
                      className="demo-card rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-left cursor-pointer"
                    >
                      <p className="truncate text-[12px] font-semibold text-[#142B4A]">{st.name}</p>
                      <p className="truncate text-[11px] text-[#64748B]">{st.email}</p>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={autoFillAdmin}
                    className="demo-card rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-left cursor-pointer"
                  >
                    <p className="truncate text-[12px] font-semibold text-[#142B4A]">Admin</p>
                    <p className="truncate text-[11px] text-[#64748B]">admin@itvertex.edu</p>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
