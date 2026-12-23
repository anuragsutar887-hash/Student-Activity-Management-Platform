import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  FilePlus2,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Search,
  Settings,
  ShieldCheck,
  Tags,
  UserCog,
  UserRound,
  X,
  ChartNoAxesCombined,
} from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/authContextValue.js'
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll.js'
import { getAllActivities, getActivitiesForStudent, isStaffSubmitted } from '../../services/activityService.js'
import { getAcademicClassById, getClassMemberships, getStaffAssignments } from '../../services/academicService.js'
import ITPulseLogo from './ITPulseLogo.jsx'

const NAV_SECTIONS_BY_ROLE = {
  student: [
    {
      label: 'Overview',
      items: [
        { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard, end: true },
      ],
    },
    {
      label: 'Activities',
      items: [
        { label: 'Upload Activity', to: '/student/activity/add', icon: PlusCircle },
        { label: 'My Activities', to: '/student/activities', icon: ClipboardList },
      ],
    },
    {
      label: 'Account',
      items: [
        { label: 'My Profile', to: '/student/profile', icon: UserRound },
      ],
    },
  ],
  staff: [
    {
      label: 'Overview',
      items: [
        { label: 'Dashboard', to: '/staff/dashboard', icon: LayoutDashboard, end: true },
      ],
    },
    {
      label: 'Verification',
      items: [
        { label: 'Pending Review', to: '/staff/pending', icon: ClipboardCheck },
        { label: 'Verified Records', to: '/staff/verified', icon: ShieldCheck },
        { label: 'Rejected Records', to: '/staff/rejected', icon: ClipboardList },
        { label: 'Add Certificate', to: '/staff/activity/add', icon: FilePlus2 },
      ],
    },
    {
      label: 'Academic',
      items: [
        { label: 'My Batches', to: '/staff/groups', icon: CalendarDays },
        { label: 'Student Directory', to: '/staff/students', icon: GraduationCap },
        { label: 'Documents', to: '/staff/documents', icon: FileText },
        { label: 'Reports', to: '/staff/reports', icon: ChartNoAxesCombined },
      ],
    },
    {
      label: 'Account',
      items: [
        { label: 'My Profile', to: '/staff/profile', icon: UserRound },
      ],
    },
  ],
  admin: [
    {
      label: 'Overview',
      items: [
        { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard, end: true },
      ],
    },
    {
      label: 'Management',
      items: [
        { label: 'Students', to: '/admin/students', icon: GraduationCap },
        { label: 'Staff', to: '/admin/staff', icon: UserCog },
        { label: 'Academic Batches', to: '/admin/groups', icon: BookOpen },
        { label: 'Categories', to: '/admin/categories', icon: Tags },
      ],
    },
    {
      label: 'Activities',
      items: [
        { label: 'All Activities', to: '/admin/activities', icon: ClipboardList },
        { label: 'Verification Queue', to: '/admin/verification', icon: ClipboardCheck },
        { label: 'Documents', to: '/admin/documents', icon: FileText },
      ],
    },
    {
      label: 'Analytics & System',
      items: [
        { label: 'Reports', to: '/admin/reports', icon: ChartNoAxesCombined },
        { label: 'Audit Log', to: '/admin/audit', icon: ShieldCheck },
        { label: 'Settings', to: '/admin/settings', icon: Settings },
      ],
    },
  ],
}

const ROLE_LABELS = {
  student: 'Student Portal',
  staff: 'Faculty Portal',
  admin: 'Admin Portal',
}

export default function AppShell({ children, title = 'Dashboard', role: roleProp }) {
  const { currentUser, logout } = useAuth()
  const navigate = useNavigate()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('itvertex-sidebar-collapsed') === 'true'
    } catch {
      return false
    }
  })
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [quickSearch, setQuickSearch] = useState('')

  const profileRef = useRef(null)
  const notifRef = useRef(null)

  useLockBodyScroll(mobileOpen)

  const role = String(roleProp || currentUser?.role || 'student').toLowerCase()
  const sections = NAV_SECTIONS_BY_ROLE[role] || NAV_SECTIONS_BY_ROLE.student
  const name = currentUser?.name || (role === 'student' ? 'Student' : role === 'staff' ? 'Staff Member' : 'Administrator')
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase() || 'U'
  const profilePath = `/${role}/profile`
  const prn = currentUser?.prn || ''
  const userKey = String(currentUser?.prn || currentUser?.email || currentUser?.id || 'guest').toLowerCase()
  const seenStorageKey = `itvertex-seen-notifs-${role}-${userKey}`

  const [seenNotifKeys, setSeenNotifKeys] = useState(() => {
    try {
      const raw = localStorage.getItem(seenStorageKey)
      const parsed = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  })

  // Close popovers on outside click / Escape
  useEffect(() => {
    function handleMouseDown(e) {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false)
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false)
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setProfileOpen(false)
        setNotifOpen(false)
        setMobileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  function toggleCollapse() {
    setCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem('itvertex-sidebar-collapsed', String(next))
      } catch {
        /* ignore */
      }
      return next
    })
  }

  // Real notifications derived from actual application records (zero fake data)
  const notifications = useMemo(() => {
    try {
      if (role === 'student') {
        const ids = [currentUser?.prn, currentUser?.roll_no, currentUser?.id].filter(Boolean)
        const list = getActivitiesForStudent(ids)
        return list
          .filter((a) => a.status === 'Rejected' || a.status === 'Verified')
          .slice(0, 5)
          .map((a) => ({
            id: a.id,
            seenKey: `${a.id}:${a.status}`,
            title: a.name,
            subtitle: a.status === 'Rejected' ? 'Revision requested' : 'Activity verified',
            status: a.status,
            to: `/student/activity/${a.id}`,
          }))
      }
      if (role === 'staff') {
        const staffEmail = currentUser?.email || ''
        const assignments = getStaffAssignments({ staffEmail, status: 'Active' })
        const assignedPrns = new Set()
        assignments.forEach((asn) => {
          const cls = getAcademicClassById(asn.class_id)
          if (!cls) return
          getClassMemberships({ classId: cls.id, status: 'Active' }).forEach((m) => {
            assignedPrns.add(String(m.student_prn || '').toUpperCase())
          })
        })
        return getAllActivities()
          .filter((a) => !isStaffSubmitted(a) && a.status === 'Pending' && assignedPrns.has(String(a.prn || a.student_id || '').toUpperCase()))
          .slice(0, 5)
          .map((a) => ({
            id: a.id,
            seenKey: `${a.id}:${a.status}`,
            title: a.name,
            subtitle: `${a.student_name} • Pending verification`,
            status: 'Pending',
            to: `/staff/verify/${a.id}`,
          }))
      }
      return getAllActivities()
        .filter((a) => a.status === 'Pending')
        .slice(0, 5)
        .map((a) => ({
          id: a.id,
          seenKey: `${a.id}:${a.status}`,
          title: a.name,
          subtitle: `${a.student_name} • Awaiting review`,
          status: 'Pending',
          to: `/admin/verification/${a.id}`,
        }))
    } catch {
      return []
    }
  }, [role, currentUser])

  const unseenCount = useMemo(
    () => notifications.filter((item) => !seenNotifKeys.includes(item.seenKey)).length,
    [notifications, seenNotifKeys]
  )

  function markNotificationsSeen(items = notifications) {
    if (!items.length) return
    setSeenNotifKeys((prev) => {
      const merged = [...new Set([...prev, ...items.map((item) => item.seenKey)])].slice(-100)
      try {
        localStorage.setItem(seenStorageKey, JSON.stringify(merged))
      } catch {
        /* ignore */
      }
      return merged
    })
  }

  function handleQuickSearchSubmit(e) {
    e.preventDefault()
    const q = quickSearch.trim()
    if (!q) return
    if (role === 'student') navigate(`/student/activities?search=${encodeURIComponent(q)}`)
    else if (role === 'staff') navigate(`/staff/students?search=${encodeURIComponent(q)}`)
    else navigate(`/admin/activities?search=${encodeURIComponent(q)}`)
  }

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  const sidebarContent = (isMobile = false) => {
    const isNarrow = !isMobile && collapsed
    return (
      <div className="flex h-full flex-col bg-[#142B4A] text-white">
        {/* Brand Header */}
        <div
          className={`flex h-[68px] shrink-0 items-center border-b border-white/10 ${
            isNarrow ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <Link
            to={`/${role}/dashboard`}
            className="flex items-center gap-2.5 min-w-0 rounded-[8px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <ITPulseLogo size={36} variant="dark" className="shrink-0" />
            {!isNarrow && (
              <div className="min-w-0">
                <span className="block font-heading text-[16px] font-bold tracking-tight text-white leading-tight truncate">
                  ITVERTEX
                </span>
                <span className="block text-[11px] font-medium text-[#94A3B8] truncate">
                  {ROLE_LABELS[role] || 'Academic Portal'}
                </span>
              </div>
            )}
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-[8px] text-[#CBD5E1] hover:bg-[#1E3A5F] hover:text-white transition cursor-pointer"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav
          aria-label="Sidebar Navigation"
          className="sidebar-scroll flex-1 overflow-y-auto px-3 py-4 space-y-5"
        >
          {sections.map((section) => (
            <div key={section.label}>
              {!isNarrow && (
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#94A3B8]">
                  {section.label}
                </p>
              )}
              <ul className="space-y-1">
                {section.items.map(({ label, to, icon: Icon, end }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={end}
                      title={isNarrow ? label : undefined}
                      onClick={() => isMobile && setMobileOpen(false)}
                      className={({ isActive }) =>
                        `group flex h-[42px] items-center rounded-[8px] text-[14px] font-medium transition-colors duration-150 ${
                          isNarrow ? 'justify-center px-0' : 'gap-3 px-3'
                        } ${
                          isActive
                            ? 'bg-[#2563EB] text-white'
                            : 'text-[#CBD5E1] hover:bg-[#1E3A5F] hover:text-white'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            size={18}
                            strokeWidth={1.9}
                            className={`shrink-0 transition-colors ${
                              isActive ? 'text-white' : 'text-[#94A3B8] group-hover:text-white'
                            }`}
                          />
                          {!isNarrow && <span className="truncate">{label}</span>}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom User Profile & Actions */}
        <div className="shrink-0 border-t border-white/10 p-3 space-y-2">
          {!isMobile && (
            <button
              type="button"
              onClick={toggleCollapse}
              title={isNarrow ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`flex h-9 w-full items-center rounded-[8px] text-[13px] font-medium text-[#CBD5E1] transition-colors hover:bg-[#1E3A5F] hover:text-white cursor-pointer ${
                isNarrow ? 'justify-center px-0' : 'gap-2.5 px-3'
              }`}
            >
              {isNarrow ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
              {!isNarrow && <span>Collapse</span>}
            </button>
          )}

          <div
            className={`flex items-center rounded-[10px] bg-white/[0.06] ${
              isNarrow ? 'justify-center p-2' : 'gap-2.5 p-2.5'
            }`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-[12px] font-bold text-white">
              {initials}
            </span>
            {!isNarrow && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-white leading-tight">{name}</p>
                <p className="truncate text-[11px] font-medium text-[#94A3B8] capitalize">
                  {role === 'student' && prn ? prn : role}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title="Log Out"
            className={`flex h-10 w-full items-center rounded-[8px] text-[13px] font-semibold text-[#CBD5E1] transition-colors hover:bg-[#DC2626]/20 hover:text-[#FEE2E2] cursor-pointer ${
              isNarrow ? 'justify-center px-0' : 'gap-2.5 px-3'
            }`}
          >
            <LogOut size={17} className="shrink-0" />
            {!isNarrow && <span>Log Out</span>}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex">
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:h-screen transition-[width] duration-200 ease-out no-print ${
          collapsed ? 'lg:w-[74px]' : 'lg:w-[250px]'
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Slide-out Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div
            role="presentation"
            onClick={() => setMobileOpen(false)}
            className="modal-backdrop-enter fixed inset-0 bg-[#142B4A]/50 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 flex h-full w-[264px] max-w-[85vw] flex-col shadow-[0_12px_40px_rgba(20,43,74,0.25)]">
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div
        className={`flex min-w-0 flex-1 flex-col transition-[padding] duration-200 ease-out print:pl-0 ${
          collapsed ? 'lg:pl-[74px]' : 'lg:pl-[250px]'
        }`}
      >
        {/* Top Navigation Bar (68px) */}
        <header className="sticky top-0 z-30 flex h-[68px] shrink-0 items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 sm:px-6 lg:px-8 no-print">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[#E2E8F0] text-[#142B4A] hover:bg-[#F1F5F9] lg:hidden cursor-pointer"
            >
              <Menu size={20} />
            </button>

            <div className="min-w-0">
              <h1 className="truncate font-heading text-[18px] sm:text-[20px] font-bold tracking-tight text-[#142B4A] leading-tight">
                {title}
              </h1>
              <p className="hidden sm:block truncate text-[12px] font-medium text-[#64748B]">
                ITVERTEX &bull; {ROLE_LABELS[role] || 'Department of Information Technology'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Quick Search */}
            <form onSubmit={handleQuickSearchSubmit} className="hidden md:block relative w-56 xl:w-72">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]"
              />
              <input
                type="search"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder={
                  role === 'student'
                    ? 'Search activities...'
                    : role === 'staff'
                      ? 'Search students...'
                      : 'Search platform...'
                }
                aria-label="Quick search"
                className="h-10 w-full rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] pl-9 pr-3 text-[13px] text-[#142B4A] placeholder:text-[#94A3B8] outline-none transition focus:border-[#2563EB] focus:bg-white focus:ring-3 focus:ring-[#2563EB]/10"
              />
            </form>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                aria-label="Notifications"
                aria-expanded={notifOpen}
                onClick={() => {
                  const next = !notifOpen
                  setNotifOpen(next)
                  if (next) markNotificationsSeen(notifications)
                  setProfileOpen(false)
                }}
                className="relative flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#E2E8F0] bg-white text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#142B4A] cursor-pointer"
              >
                <Bell size={18} />
                {unseenCount > 0 && (
                  <span
                    aria-label={`${unseenCount} unread notification${unseenCount === 1 ? '' : 's'}`}
                    className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#2563EB] ring-2 ring-white"
                  />
                )}
              </button>

              {notifOpen && (
                <div className="dropdown-enter saas-dropdown absolute right-0 top-12 z-50 w-[min(20rem,calc(100vw-2rem))] overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
                    <p className="font-heading text-[14px] font-semibold text-[#142B4A]">
                      Notifications
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        unseenCount > 0
                          ? 'bg-[#EFF6FF] text-[#2563EB]'
                          : 'bg-[#F1F5F9] text-[#64748B]'
                      }`}
                    >
                      {notifications.length}
                    </span>
                  </div>
                  <div className="max-h-72 divide-y divide-[#E2E8F0] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-[13px] text-[#64748B]">
                        You are all caught up.
                      </p>
                    ) : (
                      notifications.map((item) => (
                        <Link
                          key={item.id}
                          to={item.to}
                          onClick={() => {
                            markNotificationsSeen([item])
                            setNotifOpen(false)
                          }}
                          className="block px-4 py-3 transition hover:bg-[#F8FAFC]"
                        >
                          <p className="truncate text-[13px] font-semibold text-[#142B4A]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 truncate text-[12px] text-[#64748B]">
                            {item.subtitle}
                          </p>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                aria-label="Open user profile menu"
                aria-expanded={profileOpen}
                onClick={() => {
                  setProfileOpen((p) => !p)
                  setNotifOpen(false)
                }}
                className="flex h-10 items-center gap-2.5 rounded-[8px] border border-[#E2E8F0] bg-white pl-1.5 pr-2.5 transition hover:bg-[#F8FAFC] cursor-pointer"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#142B4A] text-[11px] font-bold text-white">
                  {initials}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block max-w-[180px] truncate text-[13px] font-semibold leading-tight text-[#142B4A]">
                    {name}
                  </span>
                  <span className="block text-[11px] font-medium capitalize text-[#64748B] leading-tight">
                    {role}
                  </span>
                </span>
                <ChevronDown
                  size={14}
                  className={`hidden text-[#94A3B8] transition-transform duration-150 sm:block ${
                    profileOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {profileOpen && (
                <div className="dropdown-enter saas-dropdown absolute right-0 top-12 z-50 w-[min(17.5rem,calc(100vw-2rem))] p-2.5">
                  <div className="flex items-center gap-3 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-[13px] font-bold text-white">
                      {initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-[#142B4A]">{name}</p>
                      <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-semibold capitalize text-[#2563EB]">
                        {role}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 space-y-1 px-2 py-1 text-[12px]">
                    {role === 'student' && (
                      <>
                        <div className="flex items-center justify-between py-1 border-b border-[#E2E8F0]">
                          <span className="text-[#64748B]">PRN</span>
                          <span className="font-mono font-semibold text-[#142B4A]">{prn || '—'}</span>
                        </div>
                        <div className="flex items-center justify-between py-1">
                          <span className="text-[#64748B]">Academic Year</span>
                          <span className="font-medium text-[#142B4A]">{currentUser?.year || '—'}</span>
                        </div>
                      </>
                    )}
                    {role !== 'student' && currentUser?.email && (
                      <div className="flex items-center justify-between gap-2 py-1">
                        <span className="text-[#64748B] shrink-0">Email</span>
                        <span className="truncate font-medium text-[#142B4A]">{currentUser.email}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-2 space-y-1 border-t border-[#E2E8F0] pt-2">
                    <Link
                      to={profilePath}
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center justify-between rounded-[8px] px-3 py-2 text-[13px] font-semibold text-[#142B4A] transition hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <UserRound size={15} /> View Profile
                      </span>
                      <ArrowRight size={14} />
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-[13px] font-semibold text-[#DC2626] transition hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      <LogOut size={15} /> Log Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="page-transition flex-1 w-full mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  )
}
