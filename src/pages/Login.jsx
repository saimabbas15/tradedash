import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'

export default function Login() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState(null) // 'sending' | 'sent' | 'error'
  const [error, setError] = useState('')
  const { session } = useAuth()
  const navigate = useNavigate()

  if (session) {
    navigate('/', { replace: true })
    return null
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setStatus('sending')
    setError('')

    // Check if user is invited (skip check if no profiles exist yet — first user bootstrap)
    const { count } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })

    if (count > 0) {
      const { data: invitation } = await supabase
        .from('invitations')
        .select('id')
        .eq('email', email.toLowerCase())
        .single()

      // Also check if already a user
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', email.toLowerCase())
        .single()

      if (!invitation && !existingProfile) {
        setError('You must be invited to access this app.')
        setStatus('error')
        return
      }
    }

    const { error: authError } = await supabase.auth.signInWithOtp({
      email: email.toLowerCase(),
    })

    if (authError) {
      setError(authError.message)
      setStatus('error')
    } else {
      setStatus('sent')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="bg-bg-card border border-border rounded-xl p-8 w-full max-w-sm">
        <h1 className="text-2xl font-bold text-accent mb-1">TradeDash</h1>
        <p className="text-text-secondary text-sm mb-6">Sign in with your email</p>

        {status === 'sent' ? (
          <div className="text-center">
            <div className="text-accent-teal text-4xl mb-3">✓</div>
            <p className="text-text-primary font-medium">Check your email</p>
            <p className="text-text-secondary text-sm mt-1">
              We sent a login link to <span className="text-text-primary">{email}</span>
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-text-secondary mb-1.5">Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="w-full"
              />
            </div>
            {error && (
              <p className="text-danger text-sm">{error}</p>
            )}
            <button
              type="submit"
              disabled={status === 'sending'}
              className="w-full bg-accent hover:bg-accent/90 text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-50"
            >
              {status === 'sending' ? 'Sending...' : 'Send Login Link'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
