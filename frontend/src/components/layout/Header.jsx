import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ClipboardList,
  FileCheck2,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PlusCircle,
  Settings,
  Shield,
  ShieldCheck,
  Sun,
  Tags,
  User,
  UserCog,
  Users,
  X,
  ChevronDown,
} from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/authContextValue.js'
import { useTheme } from '../../context/ThemeContext.jsx'
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll.js'
import ITPulseLogo from './ITPulseLogo.jsx'

const NAV_ITEMS_BY_ROLE = {
  student: [
    { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
    { label: 'Add Achievement', to: '/student/activity/add', icon: PlusCircle },
    { label: 'My Activities', to: '/student/activities', icon: ClipboardList },
    { label: 'All Activities', to: '/student/all-activities', icon: FileCheck2 },
  ],
  staff: [
    { label: 'Dashboard', to: '/staff/dashboard', icon: LayoutDashboard },
    { label: 'Submissions', to: '/staff/submissions', icon: ClipboardList },
    { label: 'Add Certificate', to: '/staff/activity/add', icon: PlusCircle },
    { label: 'My Batch', to: '/staff/groups', icon: Users },
    { label: 'Documents', to: '/staff/documents', icon: FileText },
    { label: 'Reports', to: '/staff/reports', icon: BarChart3 },
  ],
  admin: [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Students', to: '/admin/students', icon: Users },
    { label: 'Staff', to: '/admin/staff', icon: UserCog },
    { label: 'Batches', to: '/admin/groups', icon: BookOpen },
    { label: 'Activities', to: '/admin/activities', icon: ClipboardList },
    { label: 'Verification', to: '/admin/verification', icon: FileCheck2 },
    { label: 'Documents', to: '/admin/documents', icon: FileText },
    { label: 'Reports', to: '/admin/reports', icon: BarChart3 },
    { label: 'Audit', to: '/admin/audit', icon: Shield },
    { label: 'Categories', to: '/admin/categories', icon: Tags },
    { label: 'Settings', to: '/admin/settings', icon: Settings },
  ],
}

export default function Header() {
  const { currentUser, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const profileRef = useRef(null)

  useLockBodyScroll(Boolean(mobileNavOpen))

  const role = String(currentUser?.role ?? 'student').toLowerCase()
  const navLinks = NAV_ITEMS_BY_ROLE[role] || NAV_ITEMS_BY_ROLE.student
  const name = currentUser?.name ?? (role === 'student' ? 'Student' : role === 'staff' ? 'Staff' : 'Admin')
  const prn = currentUser?.prn || ''
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'U'
  const profilePath = role === 'student' ? '/student/profile' : `/${role}/profile`

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-[#1f2538] bg-white/95 dark:bg-[#0c0e17]/95 px-3 backdrop-blur sm:px-6 lg:px-8 transition-colors duration-200">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-2 sm:gap-4">
        {/* Brand */}
        <Link
          to={`/${role}/dashboard`}
          className="flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <ITPulseLogo size={34} className="shrink-0" />
          <span className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
            IT VERTEX
          </span>
        </Link>

        {/* Right Nav & Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          {/* Desktop Navigation */}
          <nav className="hidden xl:flex items-center gap-1" aria-label="Main Navigation">
            {navLinks.slice(0, 9).map(({ label, to, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to.endsWith('/dashboard')}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-[#f5b544] text-[#090b10] font-bold shadow-[0_2px_10px_rgba(245,181,68,0.25)]'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
                  }`
                }
              >
                <Icon size={14} className="shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="hidden h-6 w-px bg-slate-200 dark:bg-[#202538] xl:block" />

          {/* Theme Toggle */}
          <button
            type="button"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            onClick={toggleTheme}
            className="flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-[#232940] bg-slate-50 dark:bg-[#141724] p-2 sm:px-3 sm:py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-amber-400/50 transition-colors"
          >
            {theme === 'dark' ? (
              <>
                <Sun size={14} className="text-amber-400" />
                <span className="hidden sm:inline text-[11px] text-amber-400 font-bold">Dark</span>
              </>
            ) : (
              <>
                <Moon size={14} className="text-slate-600" />
                <span className="hidden sm:inline text-[11px] text-slate-700 font-bold">Light</span>
              </>
            )}
          </button>

          {/* User Profile */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              aria-label="Open user profile menu"
              aria-expanded={profileOpen}
              onClick={() => setProfileOpen((prev) => !prev)}
              className="flex items-center gap-2 rounded-xl p-1 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <span className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-indigo-800 text-xs font-bold text-white shadow-xs" aria-hidden="true">
                {initials}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block truncate text-xs font-bold leading-tight text-slate-800 dark:text-slate-200 max-w-[110px]">{name}</span>
                <span className="block text-[10px] capitalize font-medium text-slate-500 dark:text-slate-400">{role}</span>
              </span>
              <ChevronDown size={13} className={`hidden text-slate-400 transition-transform duration-200 sm:block ${profileOpen ? 'rotate-180' : ''}`} />
            </button>

            <div
              className={`absolute right-0 top-13 z-50 w-[min(18rem,calc(100vw-1.5rem))] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-xl ring-1 ring-black/5 dark:ring-white/10 transition-all duration-200 origin-top-right ${
                profileOpen
                  ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
                  : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'
              }`}
            >
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-700 text-sm font-bold text-white">
                  {initials}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">{name}</p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 dark:bg-indigo-950/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-300">
                    {role === 'student' ? <GraduationCap size={11} /> : role === 'staff' ? <UserCog size={11} /> : <ShieldCheck size={11} />}
                    {role}
                  </span>
                </div>
              </div>

              <div className="mt-2.5 space-y-1.5 px-2 py-1 text-xs text-slate-600 dark:text-slate-300">
                {role === 'student' && (
                  <>
                    <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-slate-400 font-semibold">PRN</span>
                      <span className="font-mono font-bold text-indigo-700 dark:text-indigo-400">{prn || '—'}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-slate-400 font-semibold">Year</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">{currentUser?.year || '—'}</span>
                    </div>
                  </>
                )}
                {role === 'staff' && (
                  <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-400 font-semibold">Email</span>
                    <span className="font-medium truncate max-w-[160px] text-slate-800 dark:text-slate-200">{currentUser?.email}</span>
                  </div>
                )}
              </div>

              <Link
                to={profilePath}
                onClick={() => setProfileOpen(false)}
                className="mt-2 flex items-center justify-between rounded-xl bg-indigo-50/70 dark:bg-indigo-950/60 px-3 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 transition hover:bg-indigo-100/70"
              >
                <span className="inline-flex items-center gap-1.5">
                  <User size={14} /> Profile
                </span>
                <ArrowRight size={13} />
              </Link>

              <div className="mt-2 border-t border-slate-100 dark:border-slate-800 pt-2">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-400 transition hover:bg-rose-100"
                >
                  <LogOut size={14} /> Log Out
                </button>
              </div>
            </div>
          </div>

          {/* Mobile / Tablet Menu Toggle */}
          <button
            type="button"
            aria-label="Toggle Navigation Menu"
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen((prev) => !prev)}
            className="rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 xl:hidden"
          >
            {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Navigation Drawer */}
      {mobileNavOpen && (
        <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-3 px-1 shadow-md xl:hidden max-h-[75vh] overflow-y-auto">
          <nav className="grid grid-cols-1 gap-1 sm:grid-cols-2 md:grid-cols-3">
            {navLinks.map(({ label, to, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to.endsWith('/dashboard')}
                onClick={() => setMobileNavOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#f5b544] text-[#090b10] font-bold shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`
                }
              >
                <Icon size={16} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </header>
  )
}
