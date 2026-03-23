import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import Card from '../components/Card'
import Modal from '../components/Modal'

const emptyForm = { symbol: '', side: 'buy', quantity: '', price: '', trade_date: new Date().toISOString().split('T')[0], notes: '' }

export default function Trades() {
  const { session } = useAuth()
  const [trades, setTrades] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)

  useEffect(() => {
    if (session) loadTrades()
  }, [session])

  async function loadTrades() {
    const { data } = await supabase
      .from('trades')
      .select('*')
      .eq('user_id', session.user.id)
      .order('trade_date', { ascending: false })
    setTrades(data || [])
    setLoading(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    await supabase.from('trades').insert({
      symbol: form.symbol.toUpperCase(),
      side: form.side,
      quantity: parseFloat(form.quantity),
      price: parseFloat(form.price),
      trade_date: form.trade_date,
      notes: form.notes || null,
      user_id: session.user.id,
    })
    setModalOpen(false)
    setForm(emptyForm)
    loadTrades()
  }

  async function handleDelete(id) {
    await supabase.from('trades').delete().eq('id', id)
    loadTrades()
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
        <h1 className="text-2xl font-bold">Trade History</h1>
        <button
          onClick={() => { setForm(emptyForm); setModalOpen(true) }}
          className="bg-accent hover:bg-accent/90 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          + Log Trade
        </button>
      </div>

      {trades.length === 0 ? (
        <Card>
          <p className="text-text-secondary text-center py-8">No trades logged yet. Click "Log Trade" to add one.</p>
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-text-secondary text-left border-b border-border">
                <th className="pb-3 font-medium">Date</th>
                <th className="pb-3 font-medium">Symbol</th>
                <th className="pb-3 font-medium">Side</th>
                <th className="pb-3 font-medium">Qty</th>
                <th className="pb-3 font-medium">Price</th>
                <th className="pb-3 font-medium">Total</th>
                <th className="pb-3 font-medium">Notes</th>
                <th className="pb-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {trades.map(t => (
                <tr key={t.id} className="border-b border-border/50 last:border-0">
                  <td className="py-3">{t.trade_date}</td>
                  <td className="py-3 font-medium">{t.symbol}</td>
                  <td className="py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                      t.side === 'buy' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'
                    }`}>
                      {t.side.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-3">{t.quantity}</td>
                  <td className="py-3">${Number(t.price).toFixed(2)}</td>
                  <td className="py-3">${(t.quantity * t.price).toFixed(2)}</td>
                  <td className="py-3 text-text-secondary max-w-32 truncate">{t.notes}</td>
                  <td className="py-3 text-right">
                    <button onClick={() => handleDelete(t.id)} className="text-danger hover:text-danger/80 text-xs">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Trade">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-text-secondary mb-1">Symbol</label>
              <input value={form.symbol} onChange={e => updateForm('symbol', e.target.value)} required className="w-full" placeholder="AAPL" />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-1">Side</label>
              <select value={form.side} onChange={e => updateForm('side', e.target.value)} className="w-full">
                <option value="buy">Buy</option>
                <option value="sell">Sell</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm text-text-secondary mb-1">Quantity</label>
              <input type="number" step="any" value={form.quantity} onChange={e => updateForm('quantity', e.target.value)} required className="w-full" />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-1">Price</label>
              <input type="number" step="any" value={form.price} onChange={e => updateForm('price', e.target.value)} required className="w-full" />
            </div>
            <div>
              <label className="block text-sm text-text-secondary mb-1">Date</label>
              <input type="date" value={form.trade_date} onChange={e => updateForm('trade_date', e.target.value)} required className="w-full" />
            </div>
          </div>
          <div>
            <label className="block text-sm text-text-secondary mb-1">Notes</label>
            <textarea value={form.notes} onChange={e => updateForm('notes', e.target.value)} className="w-full" rows={2} />
          </div>
          <button type="submit" className="w-full bg-accent hover:bg-accent/90 text-white font-medium py-2.5 rounded-lg transition-colors">
            Log Trade
          </button>
        </form>
      </Modal>
    </div>
  )
}
