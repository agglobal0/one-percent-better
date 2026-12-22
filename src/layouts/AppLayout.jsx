import React, { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  CheckSquare,
  Calendar as CalendarIcon,
  BarChart3,
  Target,
  BookOpen,
  Timer,
  ShieldAlert,
  Settings,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Flame,
  TrendingUp,
} from 'lucide-react'
import { signOut } from '../services/authService'
import { useAppData } from '../context/AppDataContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useReminders } from '../hooks/useReminders'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/tracker', label: 'Daily Tracker', icon: CheckSquare },
  { to: '/calendar', label: 'Calendar', icon: CalendarIcon },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/journal', label: 'Journal', icon: BookOpen },
  { to: '/focus', label: 'Focus Timer', icon: Timer },
  { to: '/bad-habits', label: 'Bad Habits', icon: ShieldAlert },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { profile, streaks } = useAppData()
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  // Initialize active in-tab reminder scheduler
  useReminders()

  const handleLogout = async () => {
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (err) {
      toast.error('Logout failed', err.message)
    }
  }

  const displayName =
    profile?.display_name || user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'Grower'

  return (
    <div className="min-h-screen bg-canvas text-text-primary flex flex-col md:flex-row">
      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 h-14 bg-surface/95 backdrop-blur border-b border-border px-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-accent/15 border border-accent/30 flex items-center justify-center text-accent">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <span className="text-sm font-bold tracking-tight text-text-primary">1% BETTER</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-elevated border border-border text-xs font-medium text-text-secondary tabular-nums">
            <Flame className="w-3.5 h-3.5 text-accent" />
            {streaks.currentStreak}d
          </span>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-elevated"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer Overlay */}
      {mobileOpen ? (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] h-full bg-surface border-r border-border flex flex-col p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-accent/15 border border-accent/30 flex items-center justify-center text-accent">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold tracking-tight">1% BETTER</div>
                  <div className="text-[11px] text-text-muted">Become better than yesterday</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-elevated"
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-accent/12 text-accent border border-accent/25'
                          : 'text-text-secondary hover:text-text-primary hover:bg-elevated border border-transparent'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </nav>

            <div className="pt-4 mt-4 border-t border-border space-y-2">
              <div className="px-3 py-2 rounded-lg bg-elevated/60">
                <p className="text-xs font-medium text-text-primary truncate">{displayName}</p>
                <p className="text-[11px] text-text-muted truncate">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-text-secondary hover:text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Log out</span>
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Desktop & Tablet Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 bg-surface border-r border-border sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'md:w-[72px] lg:w-60'
        }`}
      >
        {/* Brand Header */}
        <div className="h-14 px-3.5 border-b border-border flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-accent/15 border border-accent/30 flex items-center justify-center text-accent shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            {!collapsed ? (
              <div className="hidden lg:block min-w-0">
                <div className="text-sm font-bold tracking-tight text-text-primary truncate">
                  1% BETTER
                </div>
                <div className="text-[10px] text-text-muted truncate">
                  Become better than yesterday
                </div>
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-elevated transition-colors"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={item.label}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
                    collapsed ? 'justify-center' : 'md:justify-center lg:justify-start'
                  } ${
                    isActive
                      ? 'bg-accent-soft text-accent border border-accent-border'
                      : 'text-text-secondary hover:text-text-primary hover:bg-elevated border border-transparent'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed ? <span className="hidden lg:inline truncate">{item.label}</span> : null}
              </NavLink>
            )
          })}
        </nav>

        {/* Bottom User & Streak Footer */}
        <div className="p-2.5 border-t border-border space-y-2">
          {!collapsed ? (
            <div className="hidden lg:flex items-center justify-between px-3 py-2 rounded-lg bg-elevated/70 border border-border">
              <div className="min-w-0">
                <p className="text-xs font-medium text-text-primary truncate">{displayName}</p>
                <p className="text-[11px] text-text-muted truncate">Streak: {streaks.currentStreak}d</p>
              </div>
              <Flame className="w-4 h-4 text-accent shrink-0" />
            </div>
          ) : null}

          <button
            type="button"
            onClick={handleLogout}
            title="Log out"
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-text-secondary hover:text-red-400 hover:bg-red-500/10 transition-colors ${
              collapsed ? 'justify-center' : 'md:justify-center lg:justify-start'
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed ? <span className="hidden lg:inline">Log out</span> : null}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-16">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
