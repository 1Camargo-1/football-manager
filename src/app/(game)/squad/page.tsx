'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useGameStore } from '@/lib/store'
import { getPositionColor, getRatingBg, getAttrColor, formatCurrency, getPositionGroup, toBRPosition } from '@/lib/utils'
import type { Player } from '@/types/game'
import { Search, Filter, TrendingUp } from 'lucide-react'
import { PlayerAvatar } from '@/components/game/PlayerAvatar'

type SortKey = 'overall' | 'name' | 'age' | 'value' | 'pace' | 'shooting' | 'passing' | 'defending'
type FilterGroup = 'all' | 'GK' | 'DEF' | 'MID' | 'ATT'

function AttrBar({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-slate-500 w-5">{label}</span>
      <div className="flex-1 attr-bar">
        <div className="h-full rounded-full transition-all" style={{ width: `${value}%`, background: getAttrColor(value) }} />
      </div>
      <span className="text-xs font-bold w-6 text-right font-number" style={{ color: getAttrColor(value) }}>{value}</span>
    </div>
  )
}

function PlayerCard({ player, onClick, selected }: { player: Player; onClick: () => void; selected: boolean }) {
  const posColor = getPositionColor(player.position)
  const ratingStyle = getRatingBg(player.overall)

  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all hover:bg-white/5"
      style={{
        background: selected ? 'rgba(34,197,94,0.08)' : '#162032',
        border: `1px solid ${selected ? '#22c55e' : '#243447'}`,
      }}
    >
      <div className="relative">
        <PlayerAvatar playerId={player.id} nationality={String(((player as unknown) as Record<string, Record<string,unknown>>).nationality?.name ?? '').slice(0, 2).toLowerCase()} size={40}/>
        <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded text-xs font-bold flex items-center justify-center border ${ratingStyle}`} style={{ fontSize: '9px' }}>
          {player.overall}
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-white truncate">{player.name}</span>
          {player.injured && <span className="text-xs text-red-400">🤕</span>}
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <span className={`text-xs font-bold ${posColor}`}>{toBRPosition(player.position)}</span>
          <span className="text-xs text-slate-500">· {player.age} anos</span>
        </div>
      </div>
      <div className="text-right">
        <div className="text-xs text-slate-500">Pot.</div>
        <div className="text-xs font-bold" style={{ color: player.potential >= player.overall + 5 ? '#22c55e' : '#64748b' }}>
          {player.potential}
        </div>
      </div>
    </button>
  )
}

export default function SquadPage() {
  const supabase = createClient()
  const { club } = useGameStore()
  const [players, setPlayers] = useState<Player[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('overall')
  const [filterGroup, setFilterGroup] = useState<FilterGroup>('all')
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null)

  useEffect(() => { if (club) loadPlayers() }, [club])

  async function loadPlayers() {
    if (!club) return
    const { data } = await supabase.from('players').select('*, nationality:countries(name,flag_emoji)').eq('club_id', club.id).order('overall', { ascending: false })
    setPlayers((data ?? []) as Player[])
    setLoading(false)
  }

  const filtered = players
    .filter(p => {
      const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.position.toLowerCase().includes(search.toLowerCase())
      const matchGroup = filterGroup === 'all' || getPositionGroup(p.position) === filterGroup
      return matchSearch && matchGroup
    })
    .sort((a, b) => {
      if (sortKey === 'name') return a.name.localeCompare(b.name)
      return (b[sortKey] as number) - (a[sortKey] as number)
    })

  const groups: FilterGroup[] = ['all', 'GK', 'DEF', 'MID', 'ATT']
  const groupLabels: Record<FilterGroup, string> = { all: 'Todos', GK: 'Goleiros', DEF: 'Defensores', MID: 'Meias', ATT: 'Atacantes' }

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Carregando elenco...</div>

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Elenco</h1>
        <div className="text-sm text-slate-400">{players.length} jogadores</div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar jogador..."
            className="w-full pl-9 pr-4 py-2 rounded-lg text-sm text-white placeholder-slate-600 outline-none"
            style={{ background: '#162032', border: '1px solid #243447' }}
          />
        </div>

        <div className="flex rounded-lg overflow-hidden" style={{ border: '1px solid #243447' }}>
          {groups.map(g => (
            <button
              key={g}
              onClick={() => setFilterGroup(g)}
              className={`px-3 py-2 text-xs font-medium transition-colors ${
                filterGroup === g ? 'text-black' : 'text-slate-500 hover:text-slate-300'
              }`}
              style={filterGroup === g ? { background: '#22c55e' } : { background: '#162032' }}
            >
              {groupLabels[g]}
            </button>
          ))}
        </div>

        <select
          value={sortKey}
          onChange={e => setSortKey(e.target.value as SortKey)}
          className="px-3 py-2 rounded-lg text-sm text-white outline-none"
          style={{ background: '#162032', border: '1px solid #243447' }}
        >
          <option value="overall">Overall</option>
          <option value="name">Nome</option>
          <option value="age">Idade</option>
          <option value="value">Valor</option>
          <option value="pace">Velocidade</option>
          <option value="shooting">Finalização</option>
          <option value="passing">Passe</option>
          <option value="defending">Defesa</option>
        </select>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Player list */}
        <div className="space-y-2 max-h-screen overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-slate-500">Nenhum jogador encontrado</div>
          ) : (
            filtered.map(p => (
              <PlayerCard
                key={p.id}
                player={p}
                onClick={() => setSelectedPlayer(selectedPlayer?.id === p.id ? null : p)}
                selected={selectedPlayer?.id === p.id}
              />
            ))
          )}
        </div>

        {/* Player details */}
        {selectedPlayer && (
          <div className="rounded-xl p-5 space-y-5 h-fit sticky top-4" style={{ background: '#162032', border: '1px solid #243447' }}>
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xl font-bold text-white">{selectedPlayer.name}</div>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-sm font-bold ${getPositionColor(selectedPlayer.position)}`}>{selectedPlayer.position}</span>
                  <span className="text-slate-500 text-sm">· {selectedPlayer.age} anos</span>
                  {(selectedPlayer.nationality as { flag_emoji?: string })?.flag_emoji && (
                    <span>{(selectedPlayer.nationality as { flag_emoji: string }).flag_emoji}</span>
                  )}
                </div>
              </div>
              <div className={`text-2xl font-black px-3 py-2 rounded-xl border ${getRatingBg(selectedPlayer.overall)}`}>
                {selectedPlayer.overall}
              </div>
            </div>

            {/* Stats */}
            {selectedPlayer.position !== 'GK' ? (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Atributos</div>
                <AttrBar value={selectedPlayer.pace} label="PAC" />
                <AttrBar value={selectedPlayer.shooting} label="FIN" />
                <AttrBar value={selectedPlayer.passing} label="PAS" />
                <AttrBar value={selectedPlayer.dribbling} label="DRI" />
                <AttrBar value={selectedPlayer.defending} label="DEF" />
                <AttrBar value={selectedPlayer.physical} label="FIS" />
              </div>
            ) : (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Atributos (GK)</div>
                <AttrBar value={selectedPlayer.gk_diving ?? 0} label="MER" />
                <AttrBar value={selectedPlayer.gk_handling ?? 0} label="SEG" />
                <AttrBar value={selectedPlayer.gk_kicking ?? 0} label="CHU" />
                <AttrBar value={selectedPlayer.gk_reflexes ?? 0} label="REF" />
                <AttrBar value={selectedPlayer.gk_speed ?? 0} label="VEL" />
                <AttrBar value={selectedPlayer.gk_positioning ?? 0} label="POS" />
              </div>
            )}

            {/* Contract & value */}
            <div className="grid grid-cols-2 gap-3 pt-3 border-t" style={{ borderColor: '#243447' }}>
              {[
                ['Valor de mercado', formatCurrency(selectedPlayer.value)],
                ['Salário', formatCurrency(selectedPlayer.weekly_wage) + '/sem'],
                ['Potencial', String(selectedPlayer.potential)],
                ['Contrato até', new Date(selectedPlayer.contract_expires).getFullYear().toString()],
                ['Forma', `${selectedPlayer.form}/10`],
                ['Físico', `${selectedPlayer.fitness}%`],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg p-2.5" style={{ background: '#0f1923' }}>
                  <div className="text-xs text-slate-500">{label}</div>
                  <div className="text-sm font-bold text-white mt-0.5">{value}</div>
                </div>
              ))}
            </div>

            {selectedPlayer.injured && (
              <div className="rounded-lg p-3 text-sm font-medium" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444' }}>
                🤕 Jogador lesionado · {selectedPlayer.injury_duration_days} dias restantes
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
