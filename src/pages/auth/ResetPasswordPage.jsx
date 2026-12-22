import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Lock, ArrowRight } from 'lucide-react'
import { AuthLayout } from './AuthLayout'
import { Button } from '../../components/ui/Button'
import { updatePassword } from '../../services/authService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

export function ResetPasswordPage() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { user, clearRecoveryMode } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      await updatePassword(password)
      clearRecoveryMode()
      toast.success('Password updated', 'You can now continue to your dashboard.')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message || 'Unable to update password. Make sure you opened the valid reset link.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Enter a strong new password for your 1% BETTER account."
    >
      {!user ? (
        <div className="space-y-4 text-center">
          <p className="text-xs text-text-secondary leading-relaxed">
            Open this page using the password reset link sent to your email address.
          </p>
          <Link to="/forgot-password" className="block">
            <Button variant="secondary" className="w-full">
              Request a new reset link
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/25 text-xs text-red-400">
              {error}
            </div>
          ) : null}

          <div>
            <label htmlFor="new-pass" className="block text-xs font-medium text-text-secondary mb-1.5">
              New password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="new-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-elevated border border-border text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div>
            <label htmlFor="confirm-new-pass" className="block text-xs font-medium text-text-secondary mb-1.5">
              Confirm new password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="confirm-new-pass"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-elevated border border-border text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <Button type="submit" loading={loading} className="w-full h-10">
            <span>Update password</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
