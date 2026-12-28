import { useState } from 'react'
import { Lock, LogIn, AlertTriangle, ArrowLeft, Info } from 'lucide-react'
import { useAuth } from '../../lib/AuthContext.jsx'
import { navigate } from '../../lib/navigate.js'
import { SITE } from '../../config.js'

export default function AdminLogin() {
  const { signIn, isSupabaseConfigured, session, isAdmin, profileLoading, signOut } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      await signIn(email.trim(), password)
    } catch (err) {
      setError(err?.message || 'Invalid email or password. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  // Signed in, profile loaded, but NOT an administrator.
  if (session && !profileLoading && !isAdmin) {
    return (
      <div className="admin-auth-page">
        <div className="admin-auth-card">
          <div className="admin-auth-icon warn">
            <AlertTriangle size={24} />
          </div>
          <h1>Access denied</h1>
          <p className="admin-auth-sub">
            Your account (<strong>{session.user.email}</strong>) is signed in, but it does not
            have administrator permissions.
          </p>
          <p className="admin-auth-note">
            Administrator access is enforced in the database via Row Level Security. Only the
            intended administrator profile can view enquiries, customers or manage services.
          </p>
          <div className="admin-auth-actions">
            <button type="button" className="btn btn-primary" onClick={() => signOut()}>
              Sign out
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => navigate('/')}
            >
              <ArrowLeft size={16} /> Back to website
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="admin-auth-page">
      <div className="admin-auth-card">
        <button
          type="button"
          className="admin-back-link"
          onClick={() => navigate('/')}
        >
          <ArrowLeft size={15} /> Back to website
        </button>

        <div className="admin-auth-icon">
          <Lock size={22} />
        </div>
        <h1>Admin sign in</h1>
        <p className="admin-auth-sub">{SITE.name} — restricted dashboard</p>

        {!isSupabaseConfigured && (
          <p className="form-info" style={{ marginBottom: '1rem' }}>
            <Info size={15} />
            Supabase is not configured. Add <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> to <code>.env</code> and restart the dev server
            to enable administrator login.
          </p>
        )}

        <form onSubmit={handleSubmit} className="admin-login-form" noValidate>
          <div className="field">
            <label htmlFor="admin-email">Email address</label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              disabled={!isSupabaseConfigured || submitting}
            />
          </div>

          <div className="field">
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              disabled={!isSupabaseConfigured || submitting}
            />
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={!isSupabaseConfigured || submitting}
          >
            <LogIn size={16} />
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="admin-auth-foot">
          Public registration is disabled. The administrator account is created privately in the
          Supabase Dashboard.
        </p>
      </div>
    </div>
  )
}
