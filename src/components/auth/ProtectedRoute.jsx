import React from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import { SetupNotice } from './SetupNotice'

export function ProtectedRoute({ requireOnboarding = true }) {
  const { user, authLoading, isConfigured } = useAuth()
  const { profile, loading: dataLoading } = useAppData()
  const location = useLocation()

  if (!isConfigured) {
    return <SetupNotice />
  }

  if (authLoading || (user && dataLoading)) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 rounded-lg border-2 border-accent border-t-transparent animate-spin" />
        <p className="text-xs text-text-secondary">Loading your 1% BETTER workspace...</p>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (requireOnboarding && profile && !profile.onboarding_completed && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />
  }

  if (!requireOnboarding && profile && profile.onboarding_completed && location.pathname === '/onboarding') {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
