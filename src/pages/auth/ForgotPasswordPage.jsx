import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react'
import { AuthLayout } from './AuthLayout'
import { Button } from '../../components/ui/Button'
import { sendPasswordReset } from '../../services/authService'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await sendPasswordReset(email)
      setSent(true)
    } catch (err) {
      setError(err.message || 'Unable to send password reset email.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your account email and we’ll send a password recovery link."
    >
      {sent ? (
        <div className="text-center space-y-4 py-2">
          <div className="w-12 h-12 rounded-full bg-accent/15 border border-accent/30 flex items-center justify-center text-accent mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="text-sm text-text-secondary leading-relaxed">
            If an account exists for <strong className="text-text-primary">{email}</strong>, a password reset link has been sent.
          </p>
          <Link to="/login" className="block">
            <Button variant="secondary" className="w-full">
              Back to Sign in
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
            <label htmlFor="forgot-email" className="block text-xs font-medium text-text-secondary mb-1.5">
              Email address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-elevated border border-border text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <Button type="submit" loading={loading} className="w-full h-10">
            Send reset link
          </Button>

          <Link
            to="/login"
            className="flex items-center justify-center gap-1.5 text-xs text-text-secondary hover:text-text-primary pt-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign in</span>
          </Link>
        </form>
      )}
    </AuthLayout>
  )
}
