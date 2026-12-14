'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useGameStore } from '@/lib/store'
import { getPositionColor, getRatingBg, getAttrColor, formatCurrency, getPositionGroup, toBRPosition } from '@/lib/utils'
import type { Player } from '@/types/game'
import { Search, Users, Clipboard } from 'lucide-react'

type SortKey = 'overall' | 'name' | 'age' | 'value' | 'pace' | 'shooting' | 'passing' | 'defending'
type FilterGroup = 'all' | 'GK' | 'DEF' | 'MID' | 'ATT'
type Tab = 'elenco' | 'escalacao'

const FORMATION_POSITIONS: Record<string, { label: string; x: number; y: number; pos: string }[]> = {
  '4-3-3': [
    { label: 'GOL', x: 50, y: 92, pos: 'GK' },
    { label: 'LD', x: 85, y: 75, pos: 'RB' },
    { label: 'ZAG', x: 65, y: 78, pos: 'CB' },
    { label: 'ZAG', x: 35, y: 78, pos: 'CB' },
    { label: 'LE', x: 15, y: 75, pos: 'LB' },
    { label: 'VOL', x: 70, y: 55, pos: 'CM' },
    { label: 'VOL', x: 50, y: 52, pos: 'CM' },
    { label: 'VOL', x: 30, y: 55, pos: 'CM' },
    { label: 'PD', x: 80, y: 28, pos: 'RW' },
    { label: 'CA', x: 50, y: 20, pos: 'ST' },
    { label: 'PE', x: 20, y: 28, pos: 'LW' },
  ],
  '4-4-2': [
    { label: 'GOL', x: 50, y: 92, pos: 'GK' },
    { label: 'LD', x: 85, y: 75, pos: 'RB' },
    { label: 'ZAG', x: 65, y: 78, pos: 'CB' },
    { label: 'ZAG', x: 35, y: 78, pos: 'CB' },
    { label: 'LE', x: 15, y: 75, pos: 'LB' },
    { label: 'PD', x: 80, y: 52, pos: 'RM' },
    { label: 'VOL', x: 62, y: 55, pos: 'CM' },
    { label: 'VOL', x: 38, y: 55, pos: 'CM' },
    { label: 'PE', x: 20, y: 52, pos: 'LM' },
    { label: 'ATA', x: 65, y: 22, pos: 'ST' },
    { label: 'ATA', x: 35, y: 22, pos: 'ST' },
  ],
  '4-2-3-1': [
    { label: 'GOL', x: 50, y: 92, pos: 'GK' },
    { label: 'LD', x: 85, y: 75, pos: 'RB' },
    { label: 'ZAG', x: 65, y: 78, pos: 'CB' },
    { label: 'ZAG', x: 35, y: 78, pos: 'CB' },
    { label: 'LE', x: 15, y: 75, pos: 'LB' },
    { label: 'VOL', x: 65, y: 60, pos: 'CDM' },
    { label: 'VOL', x: 35, y: 60, pos: 'CDM' },
    { label: 'PD', x: 78, y: 38, pos: 'CAM' },
    { label: 'MEI', x: 50, y: 35, pos: 'CAM' },
    { label: 'PE', x: 22, y: 38, pos: 'CAM' },
    { label: 'CA', x: 50, y: 15, pos: 'ST' },
  ],
  '3-5-2': [
    { label: 'GOL', x: 50, y: 92, pos: 'GK' },
    { label: 'ZAG', x: 70, y: 76, pos: 'CB' },
    { label: 'ZAG', x: 50, y: 79, pos: 'CB' },
    { label: 'ZAG', x: 30, y: 76, pos: 'CB' },
    { label: 'LD', x: 88, y: 55, pos: 'RB' },
    { label: 'VOL', x: 68, y: 58, pos: 'CM' },
    { label: 'VOL', x: 50, y: 54, pos: 'CDM' },
    { label: 'VOL', x: 32, y: 58, pos: 'CM' },
    { label: 'LE', x: 12, y: 55, pos: 'LB' },
    { label: 'ATA', x: 65, y: 22, pos: 'ST' },
    { label: 'ATA', x: 35, y: 22, pos: 'ST' },
  ],
}

function AttrBar({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-slate-500 w-5">{label}</span>
      <div className="flex-1 h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }}>
        <div className="h-full rounded-full" style={{ width: `${value}%`, background: getAttrColor(value) }} />
      </div>
      <span className="text-xs font-bold w-6 text-right" style={{ color: getAttrColor(value) }}>{value}</span>
    </div>
  )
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

function PlayerCard({ player, onClick, selected }: { player: Player; onClick: () => void; selected: boolean }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all"
      style={{
        background: selected ? 'rgba(34,197,94,0.08)' : 'rgba(255,255,255,0.03)',
        border: `1px solid ${selected ? '#22c55e44' : 'rgba(255,255,255,0.07)'}`,
      }}
    >
      <SimpleAvatar size={36} seed={player.id} />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-white truncate">{player.name}</div>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs font-bold" style={{ color: '#22c55e' }}>{toBRPosition(player.position)}</span>
          <span className="text-xs" style={{ color: '#3d5a73' }}>· {player.age}a</span>
        </div>
      </div>
      <div className="text-sm font-black" style={{ color: player.overall >= 80 ? '#f59e0b' : player.overall >= 70 ? '#22c55e' : '#94a3b8' }}>
        {player.overall}
      </div>
    </button>
  )
}

// Lineup tab component
function LineupTab({ players }: { players: Player[] }) {
  const [formation, setFormation] = useState<keyof typeof FORMATION_POSITIONS>('4-3-3')
  const [lineup, setLineup] = useState<(Player | null)[]>(Array(11).fill(null))
  const [bench, setBench] = useState<(Player | null)[]>(Array(7).fill(null))
  const [pickingSlot, setPickingSlot] = useState<{ type: 'lineup' | 'bench'; idx: number } | null>(null)

  const usedIds = new Set([...lineup, ...bench].filter(Boolean).map(p => p!.id))
  const available = players.filter(p => !usedIds.has(p.id))

  function assignPlayer(player: Player) {
    if (!pickingSlot) return
    if (pickingSlot.type === 'lineup') {
      setLineup(prev => { const n = [...prev]; n[pickingSlot.idx] = player; return n })
    } else {
      setBench(prev => { const n = [...prev]; n[pickingSlot.idx] = player; return n })
    }
    setPickingSlot(null)
  }

  function removeFromSlot(type: 'lineup' | 'bench', idx: number) {
    if (type === 'lineup') setLineup(prev => { const n = [...prev]; n[idx] = null; return n })
    else setBench(prev => { const n = [...prev]; n[idx] = null; return n })
  }

  const positions = FORMATION_POSITIONS[formation]

  return (
    <div className="grid xl:grid-cols-3 gap-4">
      {/* Pitch */}
      <div className="xl:col-span-2">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-sm font-bold text-white">Formação:</span>
          {Object.keys(FORMATION_POSITIONS).map(f => (
            <button key={f} onClick={() => setFormation(f as keyof typeof FORMATION_POSITIONS)}
              className="px-3 py-1 rounded-lg text-xs font-bold transition-all"
              style={{ background: formation === f ? '#22c55e' : 'rgba(255,255,255,0.05)', color: formation === f ? '#000' : '#3d5a73' }}>
              {f}
            </button>
          ))}
        </div>

        {/* Football pitch */}
        <div className="relative rounded-2xl overflow-hidden" style={{
          background: 'linear-gradient(180deg, #1a4a2e 0%, #1f5c38 50%, #1a4a2e 100%)',
          border: '1px solid rgba(255,255,255,0.1)',
          aspectRatio: '3/4',
        }}>
          {/* Pitch markings */}
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 133" preserveAspectRatio="none">
            <g stroke="rgba(255,255,255,0.15)" fill="none" strokeWidth="0.5">
              <rect x="5" y="5" width="90" height="123" />
              <line x1="5" y1="66.5" x2="95" y2="66.5" />
              <circle cx="50" cy="66.5" r="10" />
              <rect x="20" y="5" width="60" height="20" />
              <rect x="30" y="5" width="40" height="10" />
              <rect x="20" y="108" width="60" height="20" />
              <rect x="30" y="118" width="40" height="10" />
              <circle cx="50" cy="5" r="1" fill="rgba(255,255,255,0.3)" />
              <circle cx="50" cy="128" r="1" fill="rgba(255,255,255,0.3)" />
            </g>
          </svg>

          {/* Player dots */}
          {positions.map((pos, idx) => {
            const player = lineup[idx]
            const isActive = pickingSlot?.type === 'lineup' && pickingSlot.idx === idx
            return (
              <div key={idx}
                className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer"
                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                onClick={() => player ? removeFromSlot('lineup', idx) : setPickingSlot({ type: 'lineup', idx })}
              >
                <div className="relative group">
                  {player ? (
                    <div className="flex flex-col items-center gap-0.5">
                      <div className="w-9 h-9 rounded-full border-2 flex items-center justify-center text-xs font-black text-white shadow-lg"
                        style={{ background: '#22c55e', borderColor: '#16a34a' }}>
                        {player.overall}
                      </div>
                      <div className="px-1.5 py-0.5 rounded text-xs font-bold whitespace-nowrap shadow"
                        style={{ background: 'rgba(0,0,0,0.75)', color: '#fff', maxWidth: '52px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {player.name.split(' ').pop()}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-0.5">
                      <div className="w-9 h-9 rounded-full border-2 border-dashed flex items-center justify-center text-xs font-bold"
                        style={{ borderColor: isActive ? '#fbbf24' : 'rgba(255,255,255,0.3)', color: isActive ? '#fbbf24' : 'rgba(255,255,255,0.4)', background: isActive ? 'rgba(251,191,36,0.1)' : 'rgba(0,0,0,0.3)' }}>
                        +
                      </div>
                      <div className="text-xs font-bold" style={{ color: isActive ? '#fbbf24' : 'rgba(255,255,255,0.4)' }}>{pos.label}</div>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Bench */}
        <div className="mt-4">
          <div className="text-xs font-black uppercase tracking-widest mb-2" style={{ color: '#1e3348' }}>Banco de Reservas</div>
          <div className="grid grid-cols-7 gap-1">
            {bench.map((player, idx) => {
              const isActive = pickingSlot?.type === 'bench' && pickingSlot.idx === idx
              return (
                <div key={idx} className="cursor-pointer"
                  onClick={() => player ? removeFromSlot('bench', idx) : setPickingSlot({ type: 'bench', idx })}>
                  {player ? (
                    <div className="rounded-lg p-1.5 text-center" style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)' }}>
                      <div className="text-xs font-black text-white">{player.overall}</div>
                      <div className="text-xs mt-0.5 truncate" style={{ color: '#22c55e', fontSize: '9px' }}>{player.name.split(' ').pop()}</div>
                    </div>
                  ) : (
                    <div className="rounded-lg p-1.5 text-center border border-dashed" style={{ borderColor: isActive ? '#fbbf24' : 'rgba(255,255,255,0.1)', background: isActive ? 'rgba(251,191,36,0.05)' : 'transparent' }}>
                      <div className="text-sm" style={{ color: isActive ? '#fbbf24' : 'rgba(255,255,255,0.2)' }}>+</div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Player selector */}
      <div>
        {pickingSlot ? (
          <div>
            <div className="text-sm font-bold text-white mb-3">
              Selecionar {pickingSlot.type === 'lineup' ? `titular (pos ${pickingSlot.idx + 1})` : `reserva ${pickingSlot.idx + 1}`}
            </div>
            <button onClick={() => setPickingSlot(null)} className="text-xs mb-3 px-3 py-1 rounded-lg" style={{ color: '#94a3b8', background: 'rgba(255,255,255,0.05)' }}>
              × Cancelar
            </button>
            <div className="space-y-1 max-h-96 overflow-y-auto" style={{ scrollbarWidth: 'none' }}>
              {available.map(p => (
                <button key={p.id} onClick={() => assignPlayer(p)}
                  className="w-full flex items-center gap-2 p-2 rounded-lg text-left hover:bg-white/5 transition-all"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <SimpleAvatar size={28} seed={p.id} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{p.name}</div>
                    <div className="text-xs" style={{ color: '#22c55e' }}>{toBRPosition(p.position)}</div>
                  </div>
                  <span className="text-xs font-black" style={{ color: '#94a3b8' }}>{p.overall}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <div className="text-sm font-bold text-white mb-3">Clique em uma posição no campo para adicionar jogadores. Clique no jogador para removê-lo.</div>
            <div className="text-xs mb-4" style={{ color: '#3d5a73' }}>Titulares: {lineup.filter(Boolean).length}/11 · Reservas: {bench.filter(Boolean).length}/7</div>
            <div className="space-y-1 max-h-80 overflow-y-auto" style={{ scrollbarWidth: 'none' }}>
              {[...lineup, ...bench].filter(Boolean).map(p => p && (
                <div key={p.id} className="flex items-center gap-2 p-2 rounded-lg" style={{ background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.15)' }}>
                  <SimpleAvatar size={24} seed={p.id} />
                  <span className="text-xs text-white truncate flex-1">{p.name}</span>
                  <span className="text-xs font-bold" style={{ color: '#22c55e' }}>{p.overall}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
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
  const [tab, setTab] = useState<Tab>('elenco')

  useEffect(() => { if (club) loadPlayers() }, [club])

  async function loadPlayers() {
    if (!club) return
    const { data } = await supabase.from('players').select('*').eq('club_id', club.id).order('overall', { ascending: false })
    setPlayers((data ?? []) as Player[])
    setLoading(false)
  }

  const filtered = players
    .filter(p => {
      const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase())
      const matchGroup = filterGroup === 'all' || getPositionGroup(p.position) === filterGroup
      return matchSearch && matchGroup
    })
    .sort((a, b) => {
      if (sortKey === 'name') return a.name.localeCompare(b.name)
      return ((b as Record<string, unknown>)[sortKey] as number) - ((a as Record<string, unknown>)[sortKey] as number)
    })

  const groups: FilterGroup[] = ['all', 'GK', 'DEF', 'MID', 'ATT']
  const groupLabels: Record<FilterGroup, string> = { all: 'Todos', GK: 'Goleiros', DEF: 'Defensores', MID: 'Meias', ATT: 'Atacantes' }

  if (loading) return (
    <div className="flex items-center justify-center h-64" style={{ color: '#3d5a73' }}>Carregando elenco...</div>
  )

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black text-white">Elenco</h1>
        <div className="text-sm" style={{ color: '#3d5a73' }}>{players.length} jogadores</div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', width: 'fit-content' }}>
        {([['elenco', Users, 'Elenco'], ['escalacao', Clipboard, 'Escalação']] as const).map(([t, Icon, label]) => (
          <button key={t} onClick={() => setTab(t)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all"
            style={{ background: tab === t ? 'rgba(34,197,94,0.15)' : 'transparent', color: tab === t ? '#22c55e' : '#3d5a73' }}>
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {tab === 'escalacao' ? (
        <LineupTab players={players} />
      ) : (
        <>
          {/* Filters */}
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-48">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#3d5a73' }} />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar jogador..."
                className="w-full pl-9 pr-4 py-2 rounded-lg text-sm text-white placeholder-slate-700 outline-none"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
              />
            </div>

            <div className="flex rounded-lg overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
              {groups.map(g => (
                <button key={g} onClick={() => setFilterGroup(g)}
                  className="px-3 py-2 text-xs font-medium transition-colors"
                  style={{ background: filterGroup === g ? '#22c55e' : 'rgba(255,255,255,0.03)', color: filterGroup === g ? '#000' : '#3d5a73' }}>
                  {groupLabels[g]}
                </button>
              ))}
            </div>

            <select
              value={sortKey}
              onChange={e => setSortKey(e.target.value as SortKey)}
              className="px-3 py-2 rounded-lg text-sm text-white outline-none"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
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
            <div className="space-y-1.5 max-h-screen overflow-y-auto pr-1" style={{ scrollbarWidth: 'thin' }}>
              {filtered.length === 0 ? (
                <div className="text-center py-12" style={{ color: '#3d5a73' }}>Nenhum jogador encontrado</div>
              ) : (
                filtered.map(p => (
                  <PlayerCard key={p.id} player={p}
                    onClick={() => setSelectedPlayer(selectedPlayer?.id === p.id ? null : p)}
                    selected={selectedPlayer?.id === p.id}
                  />
                ))
              )}
            </div>

            {/* Player details */}
            {selectedPlayer && (
              <div className="rounded-2xl p-5 space-y-5 h-fit sticky top-4" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <SimpleAvatar size={48} seed={selectedPlayer.id} />
                    <div>
                      <div className="text-lg font-black text-white">{selectedPlayer.name}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-sm font-bold" style={{ color: '#22c55e' }}>{toBRPosition(selectedPlayer.position)}</span>
                        <span className="text-sm" style={{ color: '#3d5a73' }}>· {selectedPlayer.age} anos</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-2xl font-black px-3 py-2 rounded-xl" style={{
                    background: selectedPlayer.overall >= 85 ? 'rgba(234,179,8,0.15)' : selectedPlayer.overall >= 75 ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.08)',
                    color: selectedPlayer.overall >= 85 ? '#eab308' : selectedPlayer.overall >= 75 ? '#22c55e' : '#94a3b8',
                    border: `1px solid ${selectedPlayer.overall >= 85 ? 'rgba(234,179,8,0.3)' : selectedPlayer.overall >= 75 ? 'rgba(34,197,94,0.3)' : 'rgba(255,255,255,0.1)'}`,
                  }}>
                    {selectedPlayer.overall}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="text-xs font-black uppercase tracking-widest mb-3" style={{ color: '#1e3348' }}>Atributos</div>
                  <AttrBar value={selectedPlayer.pace ?? 0} label="VEL" />
                  <AttrBar value={selectedPlayer.shooting ?? 0} label="FIN" />
                  <AttrBar value={selectedPlayer.passing ?? 0} label="PAS" />
                  <AttrBar value={selectedPlayer.dribbling ?? 0} label="DRI" />
                  <AttrBar value={selectedPlayer.defending ?? 0} label="DEF" />
                  <AttrBar value={(selectedPlayer as Record<string, unknown>).physicality as number ?? 0} label="FIS" />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  {[
                    ['Valor', formatCurrency(selectedPlayer.value)],
                    ['Salário', formatCurrency(selectedPlayer.wage) + '/m'],
                    ['Potencial', String(selectedPlayer.potential)],
                    ['Contrato', selectedPlayer.contract_end ? new Date(selectedPlayer.contract_end).getFullYear().toString() : '—'],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-lg p-2.5" style={{ background: 'rgba(255,255,255,0.03)' }}>
                      <div className="text-xs" style={{ color: '#3d5a73' }}>{label}</div>
                      <div className="text-sm font-bold text-white mt-0.5">{value}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
