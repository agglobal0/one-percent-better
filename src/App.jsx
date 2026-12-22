import React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ToastProvider } from './context/ToastContext'
import { AuthProvider } from './context/AuthContext'
import { AppDataProvider } from './context/AppDataContext'
import { PublicOnlyRoute } from './components/auth/PublicOnlyRoute'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { AppLayout } from './layouts/AppLayout'
import { LoginPage } from './pages/auth/LoginPage'
import { RegisterPage } from './pages/auth/RegisterPage'
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage'
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { DashboardPage } from './pages/DashboardPage'
import { DailyTrackerPage } from './pages/DailyTrackerPage'
import { CalendarPage } from './pages/CalendarPage'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { GoalsPage } from './pages/GoalsPage'
import { JournalPage } from './pages/JournalPage'
import { FocusTimerPage } from './pages/FocusTimerPage'
import { BadHabitsPage } from './pages/BadHabitsPage'
import { SettingsPage } from './pages/SettingsPage'

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppDataProvider>
            <Routes>
              {/* Public Auth Routes */}
              <Route element={<PublicOnlyRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              </Route>

              {/* Password Recovery Target */}
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              {/* First-time User Onboarding */}
              <Route element={<ProtectedRoute requireOnboarding={false} />}>
                <Route path="/onboarding" element={<OnboardingPage />} />
              </Route>

              {/* Protected Main Workspace */}
              <Route element={<ProtectedRoute requireOnboarding={true} />}>
                <Route element={<AppLayout />}>
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/tracker" element={<DailyTrackerPage />} />
                  <Route path="/calendar" element={<CalendarPage />} />
                  <Route path="/analytics" element={<AnalyticsPage />} />
                  <Route path="/goals" element={<GoalsPage />} />
                  <Route path="/journal" element={<JournalPage />} />
                  <Route path="/focus" element={<FocusTimerPage />} />
                  <Route path="/bad-habits" element={<BadHabitsPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>
              </Route>

              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </AppDataProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}

export default App
