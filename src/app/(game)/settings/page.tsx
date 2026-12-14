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
    setResetStatus('Limpando banco de dados...')
    try {
      const res = await fetch('/api/game/reset', { method: 'POST' })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error ?? 'Reset failed')

      setResetStatus('Limpando dados locais...')
      clearGame()
      if (typeof window !== 'undefined') {
        localStorage.removeItem('fm-game-state')
        // Clear all fm- keys
        Object.keys(localStorage).forEach(k => {
          if (k.startsWith('fm-')) localStorage.removeItem(k)
        })
      }

      setResetStatus('Redirecionando...')
      router.push('/setup')
    } catch (e) {
      console.error(e)
      setResetStatus(null)
      alert(`Erro ao reiniciar: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setResetting(false)
      setShowConfirm(false)
    }
  }

  async function handleLogout() {
    setLoggingOut(true)
    await supabase.auth.signOut()
    clearGame()
    if (typeof window !== 'undefined') localStorage.removeItem('fm-game-state')
    router.push('/auth/login')
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-black text-white tracking-tight">Configurações</h1>
        <p className="text-sm mt-1" style={{ color: '#1e3348' }}>Gerencie sua conta e carreira</p>
      </div>

      {/* Manager card */}
      <div className="rounded-2xl p-5 relative overflow-hidden" style={{ background: '#060d14', border: '1px solid #0a1825' }}>
        <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 90% 50%, rgba(0,230,118,0.04) 0%, transparent 70%)' }} />
        <div className="relative flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black text-white"
            style={{ background: 'linear-gradient(135deg, #00b848, #00e676)', boxShadow: '0 4px 15px rgba(0,230,118,0.25)' }}>
            {manager?.name?.[0]?.toUpperCase() ?? '?'}
          </div>
          <div>
            <div className="text-white font-black text-lg">{manager?.name ?? 'Treinador'}</div>
            <div className="text-sm mt-0.5" style={{ color: '#1e3348' }}>{club?.name ?? '—'}</div>
            <div className="text-xs mt-1 px-2 py-0.5 rounded inline-block" style={{ background: 'rgba(0,230,118,0.08)', color: '#00e676', border: '1px solid rgba(0,230,118,0.15)' }}>
              Treinador Ativo
            </div>
          </div>
        </div>
      </div>

      {/* Career reset */}
      <div className="rounded-2xl p-5" style={{ background: '#060d14', border: '1px solid rgba(239,68,68,0.2)' }}>
        <div className="flex items-start gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm flex-shrink-0" style={{ background: 'rgba(239,68,68,0.1)' }}>
            🔄
          </div>
          <div>
            <div className="text-white font-black">Reiniciar Carreira</div>
            <p className="text-sm mt-1" style={{ color: '#1e3348' }}>
              Apaga todos os resultados, classificações, notícias e reinicia do zero. Use se os dados ficaram corrompidos ou para começar uma nova carreira.
            </p>
          </div>
        </div>

        {resetStatus && (
          <div className="mb-4 px-4 py-2 rounded-xl text-sm font-semibold" style={{ background: 'rgba(0,230,118,0.08)', color: '#00e676', border: '1px solid rgba(0,230,118,0.15)' }}>
            {resetStatus}
          </div>
        )}

        {showConfirm ? (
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
                style={{ background: 'rgba(255,255,255,0.05)', color: '#3d5a73' }}>
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <button onClick={handleReset}
            className="px-5 py-2.5 rounded-xl text-sm font-black text-white transition-all hover:brightness-110"
            style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444' }}>
            Reiniciar Carreira
          </button>
        )}
      </div>

      {/* Logout */}
      <div className="rounded-2xl p-5" style={{ background: '#060d14', border: '1px solid #0a1825' }}>
        <div className="flex items-start gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm flex-shrink-0" style={{ background: 'rgba(255,255,255,0.05)' }}>
            🚪
          </div>
          <div>
            <div className="text-white font-black">Sair da Conta</div>
            <p className="text-sm mt-1" style={{ color: '#1e3348' }}>Encerra a sessão atual. Seus dados são preservados.</p>
          </div>
        </div>
        <button onClick={handleLogout} disabled={loggingOut}
          className="px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:brightness-110"
          style={{ background: 'rgba(255,255,255,0.05)', color: '#3d5a73', border: '1px solid #0a1825' }}>
          {loggingOut ? 'Saindo...' : 'Sair'}
        </button>
      </div>
    </div>
  )
}
