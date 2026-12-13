'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useGameStore } from '@/lib/store'
import { formatCurrency, getPositionColor, getRatingBg, getPositionGroup } from '@/lib/utils'
import type { Player } from '@/types/game'
import toast from 'react-hot-toast'

type SearchPlayer = Player & { club: { name: string; short_name: string; logo_emoji: string } | null }
type TransferRow = { id: number; status: string; transfer_fee: number; weekly_wage: number; created_at: string; player: Player; from_club: { name: string } | null; to_club: { name: string } | null }

export default function TransfersPage() {
  const supabase = createClient()
  const { club, manager } = useGameStore()
  const [activeTab, setActiveTab] = useState<'search' | 'activity'>('search')
  const [players, setPlayers] = useState<SearchPlayer[]>([])
  const [activity, setActivity] = useState<TransferRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [posFilter, setPosFilter] = useState<string>('all')
  const [maxBudget, setMaxBudget] = useState<number>(500_000_000)
  const [selected, setSelected] = useState<SearchPlayer | null>(null)
  const [offerFee, setOfferFee] = useState('')
  const [offerWage, setOfferWage] = useState('')
  const [making, setMaking] = useState(false)

  useEffect(() => { if (club) loadData() }, [club])

  async function loadData() {
    const [playersRes, activityRes] = await Promise.all([
      supabase.from('players')
        .select('*, club:clubs(name,short_name,logo_emoji)')
        .neq('club_id', club?.id)
        .order('overall', { ascending: false })
        .limit(100),
      supabase.from('transfers')
        .select('*, player:players(name,position,overall), from_club:clubs!from_club_id(name), to_club:clubs!to_club_id(name)')
        .or(`from_club_id.eq.${club?.id},to_club_id.eq.${club?.id}`)
        .order('created_at', { ascending: false })
        .limit(20),
    ])
    setPlayers((playersRes.data ?? []) as SearchPlayer[])
    setActivity((activityRes.data ?? []) as TransferRow[])
    setLoading(false)
  }

  const filtered = players.filter(p => {
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) || (p.club?.name ?? '').toLowerCase().includes(search.toLowerCase())
    const matchPos = posFilter === 'all' || getPositionGroup(p.position) === posFilter
    const matchBudget = p.value <= maxBudget
    return matchSearch && matchPos && matchBudget
  })

  const makeOffer = async () => {
    if (!selected || !club || !manager) return
    setMaking(true)
    try {
      const fee = parseFloat(offerFee.replace(/[^0-9.]/g, '')) * 1_000_000
      const wage = parseFloat(offerWage.replace(/[^0-9.]/g, '')) * 1000

      if (isNaN(fee) || fee <= 0) { toast.error('Valor de transferência inválido'); return }

      // Determine if club accepts: simple AI based on value
      const acceptanceProbability = fee >= selected.value ? 0.85 : fee >= selected.value * 0.8 ? 0.5 : 0.15
      const clubAccepts = Math.random() < acceptanceProbability

      if (!clubAccepts) {
        await supabase.from('transfers').insert({
          player_id: selected.id,
          from_club_id: selected.club_id,
          to_club_id: club.id,
          status: 'rejected_by_club',
          transfer_fee: fee,
          weekly_wage: wage,
        })
        toast.error(`${selected.club?.name ?? 'O clube'} rejeitou sua proposta por ${selected.name}`)
        setSelected(null)
        return
      }

      // Club accepted, now negotiate with player
      const playerAccepts = wage >= selected.weekly_wage * 0.9 || Math.random() > 0.4

      if (!playerAccepts) {
        await supabase.from('transfers').insert({
          player_id: selected.id,
          from_club_id: selected.club_id,
          to_club_id: club.id,
          status: 'rejected_by_player',
          transfer_fee: fee,
          weekly_wage: wage,
        })
        toast.error(`${selected.name} rejeitou os termos contratuais`)
        setSelected(null)
        return
      }

      // Transfer approved!
      await supabase.from('transfers').insert({
        player_id: selected.id,
        from_club_id: selected.club_id,
        to_club_id: club.id,
        status: 'completed',
        transfer_fee: fee,
        weekly_wage: wage,
      })

      await supabase.from('players').update({
        club_id: club.id,
        weekly_wage: wage,
        value: fee,
      }).eq('id', selected.id)

      await supabase.from('clubs').update({ budget: club.budget - fee }).eq('id', club.id)

      await supabase.from('news').insert({
        headline: `${club.name} contrata ${selected.name} por ${formatCurrency(fee)}`,
        content: `${club.name} confirmou a contratação de ${selected.name}. O jogador assinou contrato e está pronto para representar o clube.`,
        type: 'transfer',
        importance: 8,
        club_id: club.id,
      })

      toast.success(`✅ ${selected.name} contratado!`)
      setSelected(null)
      loadData()
    } catch {
      toast.error('Erro na negociação')
    } finally {
      setMaking(false)
    }
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Carregando...</div>

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Transferências</h1>
        <div className="text-sm text-slate-400">Budget: <span className="text-green-400 font-bold">{formatCurrency(club?.budget ?? 0)}</span></div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-lg w-fit" style={{ background: '#162032' }}>
        {[{ key: 'search', label: 'Buscar Jogadores' }, { key: 'activity', label: 'Atividade' }].map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key as typeof activeTab)}
            className={`px-4 py-2 text-sm font-medium rounded transition-all ${activeTab === t.key ? 'text-black' : 'text-slate-400'}`}
            style={activeTab === t.key ? { background: '#22c55e' } : {}}>
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'search' && (
        <div className="grid md:grid-cols-3 gap-4">
          {/* Filters + List */}
          <div className="md:col-span-2 space-y-3">
            <div className="flex gap-2">
              <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por nome ou clube..."
                className="flex-1 px-3 py-2 rounded-lg text-sm text-white placeholder-slate-600 outline-none"
                style={{ background: '#162032', border: '1px solid #243447' }} />
              <select value={posFilter} onChange={e => setPosFilter(e.target.value)}
                className="px-3 py-2 rounded-lg text-sm text-white outline-none"
                style={{ background: '#162032', border: '1px solid #243447' }}>
                <option value="all">Posição</option>
                <option value="GK">Goleiros</option>
                <option value="DEF">Defensores</option>
                <option value="MID">Meias</option>
                <option value="ATT">Atacantes</option>
              </select>
            </div>

            <div className="space-y-1.5 max-h-[65vh] overflow-y-auto">
              {filtered.slice(0, 60).map(p => (
                <button key={p.id} onClick={() => { setSelected(p); setOfferFee(String(Math.round(p.value / 1_000_000))); setOfferWage(String(Math.round(p.weekly_wage / 1000))) }}
                  className="w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all hover:bg-white/5"
                  style={{
                    background: selected?.id === p.id ? 'rgba(34,197,94,0.08)' : '#162032',
                    border: `1px solid ${selected?.id === p.id ? '#22c55e' : '#243447'}`,
                  }}>
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold border ${getRatingBg(p.overall)}`}>
                    {p.overall}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{p.name}</div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold ${getPositionColor(p.position)}`}>{p.position}</span>
                      <span className="text-xs text-slate-500">{p.age}a · {p.club?.short_name ?? 'Livre'}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-semibold text-white">{formatCurrency(p.value)}</div>
                    <div className="text-xs text-slate-500">{formatCurrency(p.weekly_wage)}/sem</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Offer panel */}
          {selected ? (
            <div className="rounded-xl p-5 space-y-4 h-fit sticky top-4" style={{ background: '#162032', border: '1px solid #243447' }}>
              <div>
                <div className="text-lg font-bold text-white">{selected.name}</div>
                <div className="text-sm text-slate-500">{selected.position} · {selected.age} anos · {selected.club?.name ?? 'Agente livre'}</div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[['Overall', String(selected.overall)], ['Potencial', String(selected.potential)], ['Valor', formatCurrency(selected.value)], ['Salário atual', formatCurrency(selected.weekly_wage) + '/sem']].map(([l, v]) => (
                  <div key={l} className="rounded-lg p-2.5" style={{ background: '#0f1923' }}>
                    <div className="text-xs text-slate-500">{l}</div>
                    <div className="text-sm font-bold text-white mt-0.5">{v}</div>
                  </div>
                ))}
              </div>
              <div className="space-y-3 pt-2 border-t" style={{ borderColor: '#243447' }}>
                <div>
                  <label className="text-xs text-slate-500 block mb-1">Proposta (milhões €)</label>
                  <input type="number" value={offerFee} onChange={e => setOfferFee(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none"
                    style={{ background: '#0f1923', border: '1px solid #243447' }} />
                </div>
                <div>
                  <label className="text-xs text-slate-500 block mb-1">Salário ofertado (mil €/semana)</label>
                  <input type="number" value={offerWage} onChange={e => setOfferWage(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none"
                    style={{ background: '#0f1923', border: '1px solid #243447' }} />
                </div>
                <button onClick={makeOffer} disabled={making}
                  className="w-full py-2.5 rounded-lg text-sm font-bold transition-all disabled:opacity-50"
                  style={{ background: '#22c55e', color: '#000' }}>
                  {making ? '⏳ Negociando...' : '💬 Fazer Proposta'}
                </button>
              </div>
            </div>
          ) : (
            <div className="hidden md:flex items-center justify-center rounded-xl" style={{ background: '#162032', border: '1px solid #243447', minHeight: 200 }}>
              <span className="text-slate-500 text-sm">Selecione um jogador</span>
            </div>
          )}
        </div>
      )}

      {activeTab === 'activity' && (
        <div className="space-y-2">
          {activity.length === 0 ? (
            <div className="text-center py-16 text-slate-500">Nenhuma negociação ainda</div>
          ) : (
            activity.map(t => (
              <div key={t.id} className="flex items-center gap-4 p-4 rounded-xl" style={{ background: '#162032', border: '1px solid #243447' }}>
                <div className={`text-xs font-bold px-2 py-1 rounded-full ${
                  t.status === 'completed' ? 'result-w' :
                  t.status.startsWith('rejected') ? 'result-l' : 'result-d'
                }`}>
                  {t.status === 'completed' ? '✓' : t.status.startsWith('rejected') ? '✗' : '⏳'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-white">{t.player?.name}</div>
                  <div className="text-xs text-slate-500">
                    {t.from_club?.name} → {t.to_club?.name}
                    {t.status === 'rejected_by_club' && ' · Recusado pelo clube'}
                    {t.status === 'rejected_by_player' && ' · Recusado pelo jogador'}
                    {t.status === 'completed' && ' · Concluído'}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-white">{formatCurrency(t.transfer_fee)}</div>
                  <div className="text-xs text-slate-500">{formatCurrency(t.weekly_wage)}/sem</div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
