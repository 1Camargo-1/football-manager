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

  async function handleReset() {
    if (!showConfirm) {
      setShowConfirm(true)
      return
    }
    setResetting(true)
    try {
      const res = await fetch('/api/game/reset', { method: 'POST' })
      if (!res.ok) throw new Error('Reset failed')
      clearGame()
      router.push('/setup')
    } catch (e) {
      console.error(e)
      alert('Erro ao reiniciar. Tente novamente.')
    } finally {
      setResetting(false)
      setShowConfirm(false)
    }
  }

  async function handleLogout() {
    setLoggingOut(true)
    await supabase.auth.signOut()
    clearGame()
    router.push('/auth/login')
  }

  return (
    <div className="p-6" style={{ background: '#080c14', minHeight: '100vh' }}>
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-white mb-2">Configurações</h1>
        <p className="text-slate-400 text-sm mb-8">Gerencie sua conta e carreira</p>

        {/* Manager info */}
        <div className="rounded-2xl p-6 mb-6" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <h2 className="text-white font-semibold mb-4">Perfil do Treinador</h2>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold text-white" style={{ background: 'linear-gradient(135deg,#22c55e,#16a34a)' }}>
              {manager?.name?.[0]?.toUpperCase() ?? '?'}
            </div>
            <div>
              <div className="text-white font-bold text-lg">{manager?.name ?? 'Treinador'}</div>
              <div className="text-slate-400 text-sm">{club?.name ?? '—'}</div>
              <div className="text-slate-500 text-xs mt-1">Temporada atual</div>
            </div>
          </div>
        </div>

        {/* Career reset */}
        <div className="rounded-2xl p-6 mb-6" style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)' }}>
          <h2 className="text-white font-semibold mb-2">Reiniciar Carreira</h2>
          <p className="text-slate-400 text-sm mb-4">
            Apaga todos os resultados, classificações e notícias e reinicia a temporada do zero.
            Útil se os dados ficaram corrompidos ou você quer começar de novo.
          </p>

          {showConfirm ? (
            <div className="rounded-xl p-4 mb-4" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)' }}>
              <p className="text-red-400 font-semibold text-sm mb-3">⚠️ Tem certeza? Esta ação não pode ser desfeita!</p>
              <div className="flex gap-3">
                <button onClick={handleReset} disabled={resetting}
                  className="px-6 py-2 rounded-xl text-sm font-bold text-white transition-all"
                  style={{ background: '#ef4444', opacity: resetting ? 0.6 : 1 }}>
                  {resetting ? 'Reiniciando...' : 'Sim, reiniciar tudo'}
                </button>
                <button onClick={() => setShowConfirm(false)}
                  className="px-6 py-2 rounded-xl text-sm font-bold transition-all"
                  style={{ background: 'rgba(255,255,255,0.08)', color: '#94a3b8' }}>
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <button onClick={handleReset}
              className="px-6 py-2.5 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90"
              style={{ background: 'rgba(239,68,68,0.3)', border: '1px solid rgba(239,68,68,0.5)' }}>
              Reiniciar Carreira
            </button>
          )}
        </div>

        {/* Logout */}
        <div className="rounded-2xl p-6" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <h2 className="text-white font-semibold mb-2">Sair da Conta</h2>
          <p className="text-slate-400 text-sm mb-4">Encerra a sessão atual. Seus dados são preservados.</p>
          <button onClick={handleLogout} disabled={loggingOut}
            className="px-6 py-2.5 rounded-xl text-sm font-bold transition-all"
            style={{ background: 'rgba(255,255,255,0.08)', color: '#94a3b8', border: '1px solid rgba(255,255,255,0.12)' }}>
            {loggingOut ? 'Saindo...' : 'Sair'}
          </button>
        </div>
      </div>
    </div>
  )
}
