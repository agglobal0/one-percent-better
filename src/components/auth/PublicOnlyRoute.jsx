import React from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { SetupNotice } from './SetupNotice'

export function PublicOnlyRoute() {
  const { user, authLoading, isConfigured } = useAuth()

  if (!isConfigured) {
    return <SetupNotice />
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="w-7 h-7 rounded-lg border-2 border-accent border-t-transparent animate-spin" />
      </div>
    )
  }

  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
