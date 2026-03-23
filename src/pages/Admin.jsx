import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import Card from '../components/Card'

export default function Admin() {
  const { session } = useAuth()
  const [email, setEmail] = useState('')
  const [invitations, setInvitations] = useState([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState(null)

  useEffect(() => {
    loadInvitations()
  }, [])

  async function loadInvitations() {
    const { data } = await supabase
      .from('invitations')
      .select('*')
      .order('created_at', { ascending: false })
    setInvitations(data || [])
    setLoading(false)
  }

  async function handleInvite(e) {
    e.preventDefault()
    setSending(true)
    setMessage(null)

    const normalizedEmail = email.toLowerCase().trim()

    // Check if already invited
    const existing = invitations.find(i => i.email === normalizedEmail)
    if (existing) {
      setMessage({ type: 'error', text: 'This email has already been invited.' })
      setSending(false)
      return
    }

    const { error } = await supabase.from('invitations').insert({
      email: normalizedEmail,
      invited_by: session.user.id,
    })

    if (error) {
      setMessage({ type: 'error', text: error.message })
    } else {
      setMessage({ type: 'success', text: `Invitation added for ${normalizedEmail}. Share the app URL with them to sign in.` })
      setEmail('')
      loadInvitations()
    }
    setSending(false)
  }

  async function handleRemove(id) {
    await supabase.from('invitations').delete().eq('id', id)
    loadInvitations()
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Admin - Invitations</h1>

      {/* Invite Form */}
      <Card className="mb-6">
        <h2 className="text-lg font-semibold mb-4">Invite User</h2>
        <form onSubmit={handleInvite} className="flex gap-3">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="user@example.com"
            className="flex-1"
          />
          <button
            type="submit"
            disabled={sending}
            className="bg-accent hover:bg-accent/90 text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors disabled:opacity-50 shrink-0"
          >
            {sending ? 'Adding...' : 'Add Invite'}
          </button>
        </form>
        {message && (
          <p className={`text-sm mt-3 ${message.type === 'error' ? 'text-danger' : 'text-success'}`}>
            {message.text}
          </p>
        )}
      </Card>

      {/* Invitations List */}
      <Card>
        <h2 className="text-lg font-semibold mb-4">Invitations</h2>
        {loading ? (
          <div className="flex justify-center py-4">
            <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        ) : invitations.length === 0 ? (
          <p className="text-text-secondary text-sm">No invitations yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-text-secondary text-left border-b border-border">
                <th className="pb-3 font-medium">Email</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium">Date</th>
                <th className="pb-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {invitations.map(inv => (
                <tr key={inv.id} className="border-b border-border/50 last:border-0">
                  <td className="py-3">{inv.email}</td>
                  <td className="py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                      inv.status === 'accepted'
                        ? 'bg-success/10 text-success'
                        : 'bg-warning/10 text-warning'
                    }`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="py-3 text-text-secondary">{new Date(inv.created_at).toLocaleDateString()}</td>
                  <td className="py-3 text-right">
                    {inv.status === 'pending' && (
                      <button onClick={() => handleRemove(inv.id)} className="text-danger hover:text-danger/80 text-xs">Remove</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  )
}
