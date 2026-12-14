'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useGameStore } from '@/lib/store'
import { createClient } from '@/lib/supabase/client'

export default function SettingsPage() {
  const router = useRouter()
  const { manager, club, reset: clearGame } = useGameStore()
  const supabase = createClient()
  const [resetting, setResetting] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [resetStatus, setResetStatus] = useState<string | null>(null)

  async function handleReset() {
    if (!showConfirm) { setShowConfirm(true); return }
    setResetting(true)
    setResetStatus('Autenticando...')
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Não autenticado')

      setResetStatus('Limpando banco de dados...')

      // Call RPC directly from client (SECURITY DEFINER bypasses RLS)
      const { error: rpcError } = await supabase.rpc('reset_career_data', { p_user_id: user.id })

      if (rpcError) {
        console.error('RPC error, trying fallback:', rpcError)
        // Fallback: manual deletes
        await supabase.from('managers').delete().eq('user_id', user.id)
        await supabase.from('news').delete().gte('id', 0)
        // Reset matches (home_score/away_score allow null after migration)
        const { error: matchErr } = await supabase.from('matches')
          .update({ status: 'scheduled', home_score: null, away_score: null, match_data: null, attendance: null })
          .eq('status', 'completed')
        if (matchErr) console.error('Match reset error:', matchErr)
        // Reset standings
        const { error: standErr } = await supabase.from('standings')
          .update({ played: 0, won: 0, drawn: 0, lost: 0, goals_for: 0, goals_against: 0, points: 0 })
          .gte('played', 0)
        if (standErr) console.error('Standings reset error:', standErr)
      }

      setResetStatus('Limpando dados locais...')
      clearGame()
      if (typeof window !== 'undefined') {
        // Clear ALL localStorage keys related to game
        const keysToRemove = Object.keys(localStorage).filter(k =>
          k.startsWith('fm-') || k.includes('football') || k.includes('manager')
        )
        keysToRemove.forEach(k => localStorage.removeItem(k))
        localStorage.removeItem('fm-game-state')
      }

      setResetStatus('Reiniciando...')
      // Force a full page reload to clear any in-memory state
      window.location.href = '/setup'
    } catch (e) {
      console.error('Reset failed:', e)
      setResetStatus(null)
      alert(`Erro ao reiniciar: ${e instanceof Error ? e.message : String(e)}`)
      setResetting(false)
      setShowConfirm(false)
    }
  }

  async function handleLogout() {
    setLoggingOut(true)
    await supabase.auth.signOut()
    clearGame()
    if (typeof window !== 'undefined') localStorage.clear()
    window.location.href = '/'
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-black text-white tracking-tight">Configurações</h1>
        <p className="text-sm mt-1" style={{ color: '#4a7a9b' }}>Gerencie sua conta e carreira</p>
      </div>

      {/* Manager card */}
      <div className="rounded-2xl p-5 relative overflow-hidden" style={{ background: '#060d14', border: '1px solid #0a1825' }}>
        <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 90% 50%, rgba(0,230,118,0.05) 0%, transparent 70%)' }} />
        <div className="relative flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black text-white"
            style={{ background: 'linear-gradient(135deg, #00b848, #00e676)', boxShadow: '0 4px 15px rgba(0,230,118,0.3)' }}>
            {manager?.name?.[0]?.toUpperCase() ?? '?'}
          </div>
          <div>
            <div className="text-white font-black text-lg">{manager?.name ?? 'Treinador'}</div>
            <div className="text-sm mt-0.5" style={{ color: '#4a7a9b' }}>{club?.name ?? '—'}</div>
            <div className="text-xs mt-1 px-2 py-0.5 rounded inline-block" style={{ background: 'rgba(0,230,118,0.1)', color: '#00e676', border: '1px solid rgba(0,230,118,0.2)' }}>
              Treinador Ativo
            </div>
          </div>
        </div>
      </div>

      {/* Career reset */}
      <div className="rounded-2xl p-5" style={{ background: '#060d14', border: '1px solid rgba(239,68,68,0.25)' }}>
        <div className="flex items-start gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm flex-shrink-0" style={{ background: 'rgba(239,68,68,0.12)' }}>
            🔄
          </div>
          <div>
            <div className="text-white font-black">Reiniciar Carreira</div>
            <p className="text-sm mt-1" style={{ color: '#4a7a9b' }}>
              Apaga todos os resultados, classificações, notícias e reinicia do zero. Dados do banco e locais são completamente limpos.
            </p>
          </div>
        </div>

        {resetStatus && (
          <div className="mb-4 px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2" style={{ background: 'rgba(0,230,118,0.08)', color: '#00e676', border: '1px solid rgba(0,230,118,0.2)' }}>
            <span className="animate-spin text-xs">⟳</span> {resetStatus}
          </div>
        )}

        {showConfirm && !resetting ? (
          <div className="rounded-xl p-4 mb-4" style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.3)' }}>
            <p className="text-sm font-bold mb-3" style={{ color: '#ef4444' }}>⚠️ Esta ação apaga TUDO e não pode ser desfeita!</p>
            <div className="flex gap-3">
              <button onClick={handleReset} disabled={resetting}
                className="px-5 py-2 rounded-xl text-sm font-black text-white transition-all"
                style={{ background: '#ef4444', opacity: resetting ? 0.6 : 1 }}>
                {resetting ? 'Reiniciando...' : 'Sim, apagar tudo'}
              </button>
              <button onClick={() => setShowConfirm(false)}
                className="px-5 py-2 rounded-xl text-sm font-semibold transition-all"
                style={{ background: 'rgba(255,255,255,0.05)', color: '#4a7a9b' }}>
                Cancelar
              </button>
            </div>
          </div>
        ) : !resetting ? (
          <button onClick={handleReset}
            className="px-5 py-2.5 rounded-xl text-sm font-black transition-all hover:brightness-110"
            style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444' }}>
            Reiniciar Carreira
          </button>
        ) : null}
      </div>

      {/* Logout */}
      <div className="rounded-2xl p-5" style={{ background: '#060d14', border: '1px solid #0a1825' }}>
        <div className="flex items-start gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm flex-shrink-0" style={{ background: 'rgba(255,255,255,0.05)' }}>
            🚪
          </div>
          <div>
            <div className="text-white font-black">Sair da Conta</div>
            <p className="text-sm mt-1" style={{ color: '#4a7a9b' }}>Encerra a sessão atual. Seus dados são preservados.</p>
          </div>
        </div>
        <button onClick={handleLogout} disabled={loggingOut}
          className="px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:brightness-110"
          style={{ background: 'rgba(255,255,255,0.05)', color: '#6b8fa8', border: '1px solid #0a1825' }}>
          {loggingOut ? 'Saindo...' : 'Sair da Conta'}
        </button>
      </div>
    </div>
  )
}
