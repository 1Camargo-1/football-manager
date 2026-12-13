'use client'
import { useState, useEffect } from 'react'
import { useGameStore } from '@/lib/store'
import { createClient } from '@/lib/supabase/client'
import { toBRPosition } from '@/lib/utils'

type YouthPlayer = {
  id: number
  name: string
  age: number
  position: string
  potential: number
  overall: number
  nationality: string
  flag: string
  natKey: string
  category: 'sub-15' | 'sub-17' | 'sub-20' | 'sub-23'
  monthsToPromotion: number
}

function generateYouthPlayers(clubId: number, seed: number): YouthPlayer[] {
  const rng = (n: number) => {
    let x = ((n * 1103515245 + 12345) & 0x7fffffff) ^ seed
    x = Math.imul(x, 1664525) + 1013904223
    return Math.abs(x % 100000) / 100000
  }

  const positions = ['GK','CB','LB','RB','CDM','CM','CAM','LW','RW','ST']
  const firstNames = ['Lucas','Gabriel','Mateus','Rafael','Felipe','João','Pedro','Bruno','Vinícius','Thiago','Rodrigo','Eduardo','Leonardo','Gustavo','Henrique']
  const lastNames = ['Silva','Santos','Oliveira','Costa','Souza','Ferreira','Lima','Pereira','Alves','Gomes','Rodrigues','Carvalho','Neto','Araújo','Martins']
  const nationalities = [
    {name:'Brasil',flag:'🇧🇷',key:'br'},
    {name:'Argentina',flag:'🇦🇷',key:'ar'},
    {name:'Colômbia',flag:'🇨🇴',key:'co'},
    {name:'Uruguai',flag:'🇺🇾',key:'uy'},
    {name:'Portugal',flag:'🇵🇹',key:'pt'},
  ]
  const categories: Array<YouthPlayer['category']> = ['sub-15','sub-17','sub-20','sub-23']
  const ageByCategory: Record<string, [number,number]> = {
    'sub-15':[14,15],'sub-17':[16,17],'sub-20':[18,20],'sub-23':[21,23]
  }

  const players: YouthPlayer[] = []
  for (let i = 0; i < 40; i++) {
    const r = (offset: number) => rng(clubId * 1000 + i * 37 + offset)
    const catIdx = Math.floor(r(1) * 4) % 4
    const category = categories[catIdx]
    const [ageMin, ageMax] = ageByCategory[category]
    const age = ageMin + Math.floor(r(2) * (ageMax - ageMin + 1))
    const potential = 55 + Math.floor(r(3) * 45)
    const natIdx = Math.floor(r(5) * nationalities.length) % nationalities.length
    const nat = nationalities[natIdx]
    const catOrder = categories.indexOf(category)
    const fnIdx = Math.floor(r(6) * firstNames.length) % firstNames.length
    const lnIdx = Math.floor(r(7) * lastNames.length) % lastNames.length
    const posIdx = Math.floor(r(8) * positions.length) % positions.length

    players.push({
      id: clubId * 1000 + i + 5000,
      name: `${firstNames[fnIdx]} ${lastNames[lnIdx]}`,
      age,
      position: positions[posIdx],
      potential,
      overall: Math.max(45, potential - 15 - Math.floor(r(9) * 20)),
      nationality: nat.name,
      flag: nat.flag,
      natKey: nat.key,
      category,
      monthsToPromotion: 6 + Math.floor(r(10) * (catOrder < 3 ? 18 : 6)),
    })
  }
  return players
}

const CATEGORY_COLORS: Record<string, string> = {
  'sub-15': '#f59e0b',
  'sub-17': '#10b981',
  'sub-20': '#3b82f6',
  'sub-23': '#8b5cf6',
  'all': '#3b82f6',
}

function SimpleAvatar({ size, seed }: { size: number; seed: number }) {
  const colors = ['#ef4444','#f97316','#eab308','#22c55e','#06b6d4','#3b82f6','#8b5cf6','#ec4899']
  const bg = colors[seed % colors.length]
  const letter = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[seed % 26]
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <span style={{ color: '#fff', fontWeight: 700, fontSize: size * 0.4 }}>{letter}</span>
    </div>
  )
}

export default function AcademyPage() {
  const { club } = useGameStore()
  const [players, setPlayers] = useState<YouthPlayer[]>([])
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const [promoting, setPromoting] = useState<number | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!club?.id) return
    try {
      const youth = generateYouthPlayers(club.id, club.id * 97 + 42)
      setPlayers(youth)
    } catch (e) {
      console.error('Failed to generate youth players', e)
    }
  }, [club])

  async function promotePlayer(playerId: number) {
    if (!club?.id) return
    const player = players.find(p => p.id === playerId)
    if (!player) return
    setPromoting(playerId)
    try {
      const supabase = createClient()
      const idx = players.indexOf(player)
      const pace = 50 + Math.floor(player.potential * 0.3)
      const shooting = 40 + Math.floor(player.potential * 0.3)
      const passing = 40 + Math.floor(player.potential * 0.3)
      const defending = 40 + Math.floor(player.potential * 0.25)
      const physicality = 50 + Math.floor(player.potential * 0.2)
      const dribbling = 45 + Math.floor(player.potential * 0.3)

      // Try RPC first (bypasses RLS)
      const { error: rpcError } = await supabase.rpc('promote_youth_player', {
        p_name: player.name, p_club_id: club.id, p_position: player.position,
        p_age: player.age, p_overall: player.overall, p_potential: player.potential,
        p_jersey_number: 40 + (idx % 59), p_pace: pace, p_shooting: shooting,
        p_passing: passing, p_defending: defending, p_physicality: physicality,
        p_dribbling: dribbling,
        p_value: player.potential * 80000,
        p_wage: 3000 + player.potential * 200,
      })

      if (!rpcError) {
        setPlayers(prev => prev.filter(p => p.id !== playerId))
        setToast(`${player.name} promovido ao elenco!`)
        setPromoting(null)
        setTimeout(() => setToast(null), 3000)
        return
      }

      // Fallback: direct insert
      const { error } = await supabase.from('players').insert({
        name: player.name, club_id: club.id, position: player.position,
        age: player.age, overall: player.overall, potential: player.potential,
        jersey_number: 40 + (idx % 59), pace, shooting, passing, defending,
        physicality, dribbling,
        value: player.potential * 80000,
        wage: 3000 + player.potential * 200,
        morale: 85, contract_end: '2029-06-30',
      })
      if (!error) {
        setPlayers(prev => prev.filter(p => p.id !== playerId))
        setToast(`${player.name} promovido ao elenco!`)
      } else {
        console.error('Promote error:', error)
        setToast('Erro ao promover. Aprovação do banco pendente.')
      }
    } catch (e) {
      console.error('Promote exception:', e)
      setToast('Erro ao promover jogador.')
    }
    setPromoting(null)
    setTimeout(() => setToast(null), 3000)
  }

  const categories = ['all', 'sub-15', 'sub-17', 'sub-20', 'sub-23']
  const filtered = activeCategory === 'all' ? players : players.filter(p => p.category === activeCategory)

  const stats = {
    total: players.length,
    avgPotential: players.length ? Math.round(players.reduce((s, p) => s + p.potential, 0) / players.length) : 0,
    highPotential: players.filter(p => p.potential >= 80).length,
    readyToPromote: players.filter(p => p.monthsToPromotion <= 3).length,
  }

  if (!club) {
    return (
      <div style={{ background: '#080c14', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#64748b' }}>Carregando...</p>
      </div>
    )
  }

  return (
    <div className="p-6" style={{ background: '#080c14', minHeight: '100vh' }}>
      {toast && (
        <div className="fixed top-6 right-6 z-50 px-4 py-3 rounded-xl text-sm font-medium text-white shadow-2xl" style={{ background: '#10b981' }}>
          {toast}
        </div>
      )}

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Categorias de Base</h1>
        <p className="text-slate-400 text-sm mt-1">{club.name} — Formando as próximas estrelas</p>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total de jovens', value: stats.total, color: '#3b82f6' },
          { label: 'Potencial médio', value: stats.avgPotential, color: '#10b981' },
          { label: 'Alto potencial (80+)', value: stats.highPotential, color: '#f59e0b' },
          { label: 'Prontos p/ promoção', value: stats.readyToPromote, color: '#8b5cf6' },
        ].map(s => (
          <div key={s.label} className="rounded-xl p-4" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <div className="text-3xl font-bold" style={{ color: s.color }}>{s.value}</div>
            <div className="text-slate-400 text-sm mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="flex gap-2 mb-6">
        {categories.map(cat => (
          <button key={cat} onClick={() => setActiveCategory(cat)}
            className="px-4 py-2 rounded-xl text-sm font-semibold transition-all"
            style={{
              background: activeCategory === cat ? (CATEGORY_COLORS[cat] ?? '#3b82f6') : 'rgba(255,255,255,0.05)',
              color: activeCategory === cat ? 'white' : '#94a3b8',
              border: `1px solid ${activeCategory === cat ? (CATEGORY_COLORS[cat] ?? '#3b82f6') : 'rgba(255,255,255,0.08)'}`,
            }}>
            {cat === 'all' ? 'Todos' : cat.toUpperCase()}
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 text-slate-500">Nenhum jogador encontrado nessa categoria.</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map(player => {
          const catColor = CATEGORY_COLORS[player.category]
          const isReady = player.monthsToPromotion <= 3
          return (
            <div key={player.id} className="rounded-xl p-4 transition-all hover:scale-[1.02]"
              style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${isReady ? 'rgba(16,185,129,0.4)' : 'rgba(255,255,255,0.08)'}` }}>
              <div className="flex items-center gap-3 mb-3">
                <SimpleAvatar size={48} seed={player.id} />
                <div className="flex-1 min-w-0">
                  <div className="text-white font-semibold text-sm truncate">{player.name}</div>
                  <div className="flex items-center gap-1 mt-0.5">
                    <span className="text-sm">{player.flag}</span>
                    <span className="text-slate-400 text-xs">{player.nationality}</span>
                  </div>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full font-bold"
                  style={{ background: `${catColor}22`, color: catColor, border: `1px solid ${catColor}44` }}>
                  {player.category.toUpperCase()}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-3">
                {[{v:player.overall,l:'OVR'},{v:player.potential,l:'POT'},{v:player.age,l:'Anos'}].map(({v,l}) => (
                  <div key={l} className="text-center rounded-lg p-1.5" style={{ background: 'rgba(0,0,0,0.3)' }}>
                    <div className="font-bold text-lg" style={{ color: l==='POT' ? (player.potential>=80?'#f59e0b':player.potential>=70?'#10b981':'#94a3b8') : 'white' }}>{v}</div>
                    <div className="text-slate-500 text-xs">{l}</div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between mb-3">
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background: 'rgba(59,130,246,0.15)', color: '#60a5fa' }}>{toBRPosition(player.position)}</span>
                <span className="text-xs" style={{ color: isReady ? '#10b981' : '#94a3b8' }}>
                  {isReady ? '✅ Pronto' : `${player.monthsToPromotion} meses`}
                </span>
              </div>

              <div className="mb-3">
                <div className="flex justify-between text-xs text-slate-500 mb-1"><span>Potencial</span><span>{player.potential}/99</span></div>
                <div className="h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.1)' }}>
                  <div className="h-full rounded-full transition-all"
                    style={{ width: `${player.potential}%`, background: player.potential>=80?'#f59e0b':player.potential>=70?'#10b981':'#3b82f6' }}/>
                </div>
              </div>

              <button onClick={() => promotePlayer(player.id)}
                disabled={!isReady || promoting === player.id}
                className="w-full py-2 rounded-lg text-xs font-semibold transition-all"
                style={{ background: isReady?'rgba(16,185,129,0.15)':'rgba(255,255,255,0.05)', color: isReady?'#10b981':'#475569', border:`1px solid ${isReady?'rgba(16,185,129,0.3)':'rgba(255,255,255,0.08)'}`, cursor:isReady?'pointer':'not-allowed' }}>
                {promoting===player.id ? 'Promovendo...' : isReady ? '⬆ Promover ao elenco' : `${player.monthsToPromotion} meses restantes`}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
