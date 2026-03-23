import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import Card from '../components/Card'

export default function Dashboard() {
  const { session } = useAuth()
  const [holdings, setHoldings] = useState([])
  const [trades, setTrades] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (session) loadData()
  }, [session])

  async function loadData() {
    const [holdingsRes, tradesRes] = await Promise.all([
      supabase.from('holdings').select('*').eq('user_id', session.user.id),
      supabase.from('trades').select('*').eq('user_id', session.user.id),
    ])
    setHoldings(holdingsRes.data || [])
    setTrades(tradesRes.data || [])
    setLoading(false)
  }

  const totalInvested = holdings.reduce((sum, h) => sum + h.quantity * h.avg_cost, 0)
  const currentValue = holdings.reduce((sum, h) => sum + h.quantity * h.current_price, 0)
  const unrealizedPL = currentValue - totalInvested
  const realizedPL = trades
    .filter(t => t.side === 'sell')
    .reduce((sum, t) => {
      const holding = holdings.find(h => h.symbol === t.symbol)
      const avgCost = holding ? holding.avg_cost : 0
      return sum + (t.price - avgCost) * t.quantity
    }, 0)

  const totalTrades = trades.length
  const recentTrades = trades
    .sort((a, b) => new Date(b.trade_date) - new Date(a.trade_date))
    .slice(0, 5)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card>
          <p className="text-text-secondary text-sm mb-1">Total Invested</p>
          <p className="text-2xl font-bold">${totalInvested.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
        </Card>
        <Card>
          <p className="text-text-secondary text-sm mb-1">Current Value</p>
          <p className="text-2xl font-bold">${currentValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
        </Card>
        <Card>
          <p className="text-text-secondary text-sm mb-1">Unrealized P&L</p>
          <p className={`text-2xl font-bold ${unrealizedPL >= 0 ? 'text-success' : 'text-danger'}`}>
            {unrealizedPL >= 0 ? '+' : ''}${unrealizedPL.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </Card>
        <Card>
          <p className="text-text-secondary text-sm mb-1">Realized P&L</p>
          <p className={`text-2xl font-bold ${realizedPL >= 0 ? 'text-success' : 'text-danger'}`}>
            {realizedPL >= 0 ? '+' : ''}${realizedPL.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </Card>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <h2 className="text-lg font-semibold mb-4">Portfolio Overview</h2>
          {holdings.length === 0 ? (
            <p className="text-text-secondary text-sm">No holdings yet. Add some in the Portfolio page.</p>
          ) : (
            <div className="space-y-3">
              {holdings.map(h => (
                <div key={h.id} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{h.symbol}</p>
                    <p className="text-text-secondary text-xs">{h.quantity} shares</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">${(h.quantity * h.current_price).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                    <p className={`text-xs ${(h.current_price - h.avg_cost) >= 0 ? 'text-success' : 'text-danger'}`}>
                      {((h.current_price - h.avg_cost) / h.avg_cost * 100).toFixed(2)}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="text-lg font-semibold mb-4">Recent Trades ({totalTrades} total)</h2>
          {recentTrades.length === 0 ? (
            <p className="text-text-secondary text-sm">No trades yet. Log some in the Trades page.</p>
          ) : (
            <div className="space-y-3">
              {recentTrades.map(t => (
                <div key={t.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                      t.side === 'buy' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'
                    }`}>
                      {t.side.toUpperCase()}
                    </span>
                    <span className="font-medium">{t.symbol}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-sm">{t.quantity} @ ${t.price}</p>
                    <p className="text-text-secondary text-xs">{t.trade_date}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
