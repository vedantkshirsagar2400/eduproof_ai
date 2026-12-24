import React, { useState, useEffect } from 'react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  ChevronLeft,
  ClipboardCheck,
  FileCheck2,
  GitFork,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Settings,
  Sparkles,
  TrendingUp,
  UploadCloud,
  Users,
  X,
} from 'lucide-react'
import { Logo } from './Logo'
import { useAuth } from '../lib/auth'
import { apiRequest } from '../lib/api'
import { useToast } from '../lib/toast'
import type { AIStatus } from '../types'

interface NavItem {
  to: string
  label: string
  icon: typeof LayoutDashboard
  end?: boolean
}

const FACULTY_NAV: NavItem[] = [
  { to: '/faculty', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/faculty/students', label: 'Students', icon: Users },
  { to: '/faculty/courses', label: 'Courses & Rubrics', icon: BookOpen },
  { to: '/faculty/submissions', label: 'Submissions', icon: UploadCloud },
  { to: '/faculty/assessments', label: 'Assessment Analysis', icon: ClipboardCheck },
  { to: '/faculty/graph', label: 'Knowledge Graph', icon: GitFork },
  { to: '/faculty/viva', label: 'AI Viva', icon: Mic },
  { to: '/faculty/passports', label: 'Evidence Passport', icon: FileCheck2 },
  { to: '/faculty/settings', label: 'Settings', icon: Settings },
]

const STUDENT_NAV: NavItem[] = [
  { to: '/student', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/student/results', label: 'Results & Feedback', icon: ClipboardCheck },
  { to: '/student/gaps', label: 'Learning Gaps', icon: TrendingUp },
  { to: '/student/passports', label: 'Evidence Passports', icon: FileCheck2 },
]

interface DashboardLayoutProps {
  role: 'faculty' | 'student'
  title: string
  subtitle?: string
  children: React.ReactNode
}

export function DashboardLayout({ role, title, subtitle, children }: DashboardLayoutProps) {
  const { user, logout } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [aiStatus, setAiStatus] = useState<AIStatus | null>(null)

  useEffect(() => {
    apiRequest<AIStatus>('/dashboard/ai-status')
      .then(setAiStatus)
      .catch(() => {})
  }, [])

  const navItems = role === 'faculty' ? FACULTY_NAV : STUDENT_NAV

  const handleLogout = async () => {
    await logout()
    notify('Signed out safely.', 'info')
    navigate('/login')
  }

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="h-[68px] px-4 flex items-center justify-between border-b border-[#A9BDAA]/12 shrink-0">
        <Link to="/" className="overflow-hidden">
          {collapsed ? (
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#173C35] to-[#101A24] border border-[#D8B36A]/45 flex items-center justify-center">
              <span className="font-display font-bold text-[#D8B36A] text-sm">EP</span>
            </div>
          ) : (
            <Logo size="sm" showSubtitle />
          )}
        </Link>
        <button
          onClick={() => setCollapsed((v) => !v)}
          className="hidden lg:flex p-1.5 rounded-lg text-[#A9BDAA] hover:text-[#F5F2E9] hover:bg-[#252D32]/60 transition-colors"
          aria-label="Toggle sidebar"
        >
          <ChevronLeft className={`w-4 h-4 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#A9BDAA] hover:text-[#F5F2E9]"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {!collapsed && (
          <div className="px-3 pb-2 type-label uppercase text-[#A9BDAA]/70">
            {role === 'faculty' ? 'Faculty Console' : 'Student Portal'}
          </div>
        )}
        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `type-nav flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all ${
                  isActive
                    ? 'bg-[#173C35] text-[#F5F2E9] border border-[#D8B36A]/35 shadow-sm'
                    : 'text-[#B5C4BC] hover:text-[#F5F2E9] hover:bg-[#162330]/80 border border-transparent'
                }`
              }
              title={collapsed ? item.label : undefined}
            >
              <Icon className="w-4 h-4 shrink-0 text-[#D8B36A]" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          )
        })}
      </nav>

      {/* Footer user card */}
      <div className="p-3 border-t border-[#A9BDAA]/12 shrink-0 space-y-2">
        {!collapsed && user && (
          <div className="rounded-xl bg-[#162330]/65 border border-[#A9BDAA]/12 p-3 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#173C35] border border-[#D8B36A]/40 flex items-center justify-center font-display font-semibold text-xs text-[#F5F2E9] shrink-0">
              {user.avatar_initials}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-[#F5F2E9] truncate">{user.full_name}</div>
              <div className="text-[10.5px] font-mono text-[#A9BDAA] truncate flex items-center gap-1">
                {role === 'student' && <GraduationCap className="w-3 h-3 text-[#8EB8D8]" />}
                {user.student_id_code || user.title || user.role}
              </div>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#A9BDAA]/18 px-3 py-2 text-xs font-medium text-[#A9BDAA] hover:text-[#F5F2E9] hover:border-[#E08A7B]/45 hover:bg-[#252D32]/50 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          {!collapsed && 'Sign Out'}
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#101A24] text-[#F5F2E9] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block sticky top-0 h-screen bg-[#0B1219] border-r border-[#A9BDAA]/12 transition-all duration-200 shrink-0 ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-[264px] max-w-[82vw] bg-[#0B1219] border-r border-[#A9BDAA]/18 h-full z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-[68px] bg-[#101A24]/88 backdrop-blur-xl border-b border-[#A9BDAA]/12 px-4 sm:px-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#F5F2E9] hover:bg-[#252D32]/60"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-[22px] font-bold tracking-[-0.02em] text-[#F5F2E9] truncate">
                {title}
              </h1>
              {subtitle && <p className="text-xs text-[#A9BDAA] truncate hidden sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {aiStatus && (
              <div
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#8EB8D8]/35 bg-[#8EB8D8]/10 px-3 py-1 text-[11px] font-mono text-[#8EB8D8]"
                title={aiStatus.disclaimer}
              >
                <Sparkles className="w-3 h-3 text-[#D8B36A]" />
                {aiStatus.is_demo_mode ? 'DEMO · LOCAL AI' : `LIVE · ${aiStatus.ai_mode.toUpperCase()}`}
              </div>
            )}
            {role === 'faculty' && (
              <Link
                to="/faculty/submissions"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#D8B36A] px-3.5 py-1.5 text-xs font-semibold text-[#101A24] hover:bg-[#E5C88B] transition-colors"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Upload</span>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
