'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useGameStore } from '@/lib/store'
import { CLUBS_DATA, COMPETITIONS_DATA, COUNTRIES_DATA } from '@/data/gameData'
import { formatCurrency } from '@/lib/utils'
import toast from 'react-hot-toast'

type Step = 'name' | 'club' | 'confirm'

export default function SetupPage() {
  const [step, setStep] = useState<Step>('name')
  const [managerName, setManagerName] = useState('')
  const [selectedClubId, setSelectedClubId] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedLeague, setSelectedLeague] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()
  const { setManager, setClub } = useGameStore()

  const leagues = COMPETITIONS_DATA.filter(c => c.type === 'league')

  const filteredClubs = CLUBS_DATA.filter(club => {
    const [, name] = club
    const matchesSearch = !searchQuery || (name as string).toLowerCase().includes(searchQuery.toLowerCase())
    const matchesLeague = !selectedLeague || (club[4] as number) === selectedLeague
    return matchesSearch && matchesLeague
  })

  const selectedClub = selectedClubId ? CLUBS_DATA.find(c => c[0] === selectedClubId) : null
  const selectedCompetition = selectedClub ? COMPETITIONS_DATA.find(c => c.id === selectedClub[4]) : null
  const selectedCountry = selectedClub ? COUNTRIES_DATA.find(c => c.id === selectedClub[2]) : null

  const handleStart = async () => {
    if (!selectedClub || !managerName) return
    setLoading(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const response = await fetch('/api/game/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          managerName,
          clubId: selectedClub[0],
          userId: user.id,
        }),
      })

      if (!response.ok) {
        const err = await response.json()
        throw new Error(err.error || 'Failed to initialize game')
      }

      const data = await response.json()

      setManager(data.manager)
      setClub(data.club)

      toast.success(`Bem-vindo, Treinador ${managerName}!`)
      router.push('/dashboard')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao iniciar jogo')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto py-8">
      {/* Progress */}
      <div className="flex items-center gap-2 mb-8">
        {(['name', 'club', 'confirm'] as Step[]).map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
              step === s ? 'text-black' : s < step ? 'text-green-400' : 'text-slate-600'
            }`} style={step === s ? { background: '#22c55e' } : { background: '#162032', border: '1px solid #243447' }}>
              {i + 1}
            </div>
            {i < 2 && <div className="w-12 h-px" style={{ background: '#243447' }} />}
          </div>
        ))}
        <span className="ml-3 text-sm text-slate-400">
          {step === 'name' ? 'Seu nome' : step === 'club' ? 'Escolha o clube' : 'Confirmar'}
        </span>
      </div>

      {/* Step 1: Manager Name */}
      {step === 'name' && (
        <div className="space-y-6 animate-slide-up">
          <div>
            <h1 className="text-2xl font-bold text-white mb-2">Quem é você?</h1>
            <p className="text-slate-400">Defina o nome do seu treinador</p>
          </div>
          <div>
            <input
              type="text"
              value={managerName}
              onChange={e => setManagerName(e.target.value)}
              placeholder="Digite seu nome de treinador..."
              className="w-full px-4 py-3 rounded-xl text-white placeholder-slate-600 outline-none text-lg"
              style={{ background: '#162032', border: '1px solid #243447' }}
              autoFocus
              onKeyDown={e => e.key === 'Enter' && managerName.trim() && setStep('club')}
            />
          </div>
          <button
            onClick={() => setStep('club')}
            disabled={!managerName.trim()}
            className="px-8 py-3 rounded-xl font-semibold transition-all disabled:opacity-30"
            style={{ background: '#22c55e', color: '#000' }}
          >
            Continuar →
          </button>
        </div>
      )}

      {/* Step 2: Club Selection */}
      {step === 'club' && (
        <div className="space-y-4 animate-slide-up">
          <div>
            <h1 className="text-2xl font-bold text-white mb-2">Escolha seu clube</h1>
            <p className="text-slate-400">Qual equipe você vai comandar?</p>
          </div>

          <div className="flex gap-3">
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Buscar clube..."
              className="flex-1 px-4 py-2.5 rounded-xl text-white placeholder-slate-600 outline-none text-sm"
              style={{ background: '#162032', border: '1px solid #243447' }}
            />
            <select
              value={selectedLeague ?? ''}
              onChange={e => setSelectedLeague(e.target.value ? Number(e.target.value) : null)}
              className="px-3 py-2.5 rounded-xl text-sm text-white outline-none"
              style={{ background: '#162032', border: '1px solid #243447' }}
            >
              <option value="">Todas as ligas</option>
              {leagues.map(l => <option key={l.id} value={l.id}>{l.logo_emoji} {l.name}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 max-h-96 overflow-y-auto pr-1">
            {filteredClubs.map(club => {
              const [cid, name, shortName, , compId, reputation, budget, stadium, , , color1, , emoji] = club
              const comp = COMPETITIONS_DATA.find(c => c.id === compId)
              return (
                <button
                  key={cid as number}
                  onClick={() => setSelectedClubId(cid as number)}
                  className={`flex items-center gap-3 p-3 rounded-xl text-left transition-all ${
                    selectedClubId === cid ? 'ring-2' : 'hover:bg-white/5'
                  }`}
                  style={{
                    background: selectedClubId === cid ? 'rgba(34,197,94,0.1)' : '#162032',
                    border: `1px solid ${selectedClubId === cid ? '#22c55e' : '#243447'}`,
                    ...(selectedClubId === cid ? { ringColor: '#22c55e' } : {}),
                  }}
                >
                  <span className="text-2xl">{emoji as string}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{name as string}</div>
                    <div className="text-xs text-slate-500">{comp?.short_name} · Rep {reputation}</div>
                  </div>
                </button>
              )
            })}
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={() => setStep('name')} className="px-6 py-2.5 rounded-xl text-sm text-slate-400 hover:text-white transition-colors">
              ← Voltar
            </button>
            <button
              onClick={() => setStep('confirm')}
              disabled={!selectedClubId}
              className="flex-1 py-2.5 rounded-xl font-semibold text-sm transition-all disabled:opacity-30"
              style={{ background: '#22c55e', color: '#000' }}
            >
              Continuar →
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Confirm */}
      {step === 'confirm' && selectedClub && (
        <div className="space-y-6 animate-slide-up">
          <div>
            <h1 className="text-2xl font-bold text-white mb-2">Confirmar seleção</h1>
            <p className="text-slate-400">Revise antes de começar</p>
          </div>

          <div className="rounded-2xl p-6 space-y-4" style={{ background: '#162032', border: '1px solid #243447' }}>
            <div className="flex items-center gap-4">
              <span className="text-5xl">{selectedClub[12] as string}</span>
              <div>
                <div className="text-xl font-bold text-white">{selectedClub[1] as string}</div>
                <div className="text-sm text-slate-400">{selectedCompetition?.name} · {selectedCountry?.flag_emoji}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                ['Reputação', `${selectedClub[5]}/100`],
                ['Orçamento', formatCurrency((selectedClub[6] as number) * 1_000_000)],
                ['Estádio', selectedClub[7] as string],
                ['Fundado', selectedClub[9] as string],
              ].map(([label, value]) => (
                <div key={label as string} className="rounded-lg p-3" style={{ background: '#0f1923' }}>
                  <div className="text-xs text-slate-500">{label}</div>
                  <div className="text-sm font-semibold text-white mt-0.5">{value}</div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t" style={{ borderColor: '#243447' }}>
              <div className="text-xs text-slate-500 mb-1">Treinador</div>
              <div className="text-sm font-semibold text-white">{managerName}</div>
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={() => setStep('club')} className="px-6 py-3 rounded-xl text-sm text-slate-400 hover:text-white transition-colors">
              ← Voltar
            </button>
            <button
              onClick={handleStart}
              disabled={loading}
              className="flex-1 py-3 rounded-xl font-bold text-sm transition-all disabled:opacity-50"
              style={{ background: '#22c55e', color: '#000' }}
            >
              {loading ? '⏳ Inicializando...' : '🚀 Começar Carreira!'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
