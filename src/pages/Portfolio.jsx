import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import Card from '../components/Card'
import Modal from '../components/Modal'

const emptyForm = { symbol: '', quantity: '', avg_cost: '', current_price: '', notes: '' }

export default function Portfolio() {
  const { session } = useAuth()
  const [holdings, setHoldings] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)

  useEffect(() => {
    if (session) loadHoldings()
  }, [session])

  async function loadHoldings() {
    const { data } = await supabase
      .from('holdings')
      .select('*')
      .eq('user_id', session.user.id)
      .order('symbol')
    setHoldings(data || [])
    setLoading(false)
  }

  function openAdd() {
    setEditing(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  function openEdit(h) {
    setEditing(h)
    setForm({
      symbol: h.symbol,
      quantity: String(h.quantity),
      avg_cost: String(h.avg_cost),
      current_price: String(h.current_price),
      notes: h.notes || '',
    })
    setModalOpen(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const payload = {
      symbol: form.symbol.toUpperCase(),
      quantity: parseFloat(form.quantity),
      avg_cost: parseFloat(form.avg_cost),
      current_price: parseFloat(form.current_price),
      notes: form.notes || null,
      user_id: session.user.id,
      updated_at: new Date().toISOString(),
    }

    if (editing) {
      await supabase.from('holdings').update(payload).eq('id', editing.id)
    } else {
      await supabase.from('holdings').insert(payload)
    }

    setModalOpen(false)
    loadHoldings()
  }

  async function handleDelete(id) {
    await supabase.from('holdings').delete().eq('id', id)
    loadHoldings()
  }

  function updateForm(field, value) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Portfolio</h1>
        <button
          onClick={openAdd}
          className="bg-accent hover:bg-accent/90 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          + Add Holding
        </button>
      </div>

      {holdings.length === 0 ? (
        <Card>
          <p className="text-text-secondary text-center py-8">No holdings yet. Click "Add Holding" to get started.</p>
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-text-secondary text-left border-b border-border">
                <th className="pb-3 font-medium">Symbol</th>
                <th className="pb-3 font-medium">Qty</th>
                <th className="pb-3 font-medium">Avg Cost</th>
                <th className="pb-3 font-medium">Current</th>
                <th className="pb-3 font-medium">Value</th>
                <th className="pb-3 font-medium">P&L</th>
                <th className="pb-3 font-medium">Notes</th>
                <th className="pb-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {holdings.map(h => {
                const value = h.quantity * h.current_price
                const pl = (h.current_price - h.avg_cost) * h.quantity
                const plPct = ((h.current_price - h.avg_cost) / h.avg_cost * 100)
                return (
                  <tr key={h.id} className="border-b border-border/50 last:border-0">
                    <td className="py-3 font-medium">{h.symbol}</td>
                    <td className="py-3">{h.quantity}</td>
                    <td className="py-3">${Number(h.avg_cost).toFixed(2)}</td>
                    <td className="py-3">${Number(h.current_price).toFixed(2)}</td>
                    <td className="py-3">${value.toFixed(2)}</td>
                    <td className={`py-3 ${pl >= 0 ? 'text-success' : 'text-danger'}`}>
                      {pl >= 0 ? '+' : ''}${pl.toFixed(2)} ({plPct.toFixed(1)}%)
                    </td>
                    <td className="py-3 text-text-secondary max-w-32 truncate">{h.notes}</td>
                    <td className="py-3 text-right space-x-2">
                      <button onClick={() => openEdit(h)} className="text-accent hover:text-accent/80 text-xs">Edit</button>
                      <button onClick={() => handleDelete(h.id)} className="text-danger hover:text-danger/80 text-xs">Delete</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Holding' : 'Add Holding'}>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm text-text-secondary mb-1">Symbol</label>
            <input value={form.symbol} onChange={e => updateForm('symbol', e.target.value)} required className="w-full" placeholder="AAPL" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm text-text-secondary mb-1">Quantity</label>
              <input type="number" step="any" value={form.quantity} onChange={e => updateForm('quantity', e.target.value)} required className="w-full" />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-1">Avg Cost</label>
              <input type="number" step="any" value={form.avg_cost} onChange={e => updateForm('avg_cost', e.target.value)} required className="w-full" />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-1">Current $</label>
              <input type="number" step="any" value={form.current_price} onChange={e => updateForm('current_price', e.target.value)} required className="w-full" />
            </div>
          </div>
          <div>
            <label className="block text-sm text-text-secondary mb-1">Notes</label>
            <textarea value={form.notes} onChange={e => updateForm('notes', e.target.value)} className="w-full" rows={2} />
          </div>
          <button type="submit" className="w-full bg-accent hover:bg-accent/90 text-white font-medium py-2.5 rounded-lg transition-colors">
            {editing ? 'Update' : 'Add'} Holding
          </button>
        </form>
      </Modal>
    </div>
  )
}
