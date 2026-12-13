'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useGameStore } from '@/lib/store'
import { formatCurrency } from '@/lib/utils'
import toast from 'react-hot-toast'

type Sponsorship = { id: number; sponsor_name: string; sponsor_logo_emoji: string; type: string; annual_value: number; status: string; end_date: string }
type PendingOffer = { id: string; sponsor: string; emoji: string; type: string; value: number; duration: string }

const SPONSOR_TYPES: Record<string, string> = {
  kit_main: '👕 Patrocinador de Camisa',
  kit_sleeve: '🎽 Patrocinador de Manga',
  official_partner: '🤝 Parceiro Oficial',
  training_kit: '🏃 Uniforme de Treino',
  stadium_naming: '🏟️ Naming Rights do Estádio',
}

const POTENTIAL_SPONSORS = [
  { id: 'ps1', sponsor: 'GlobalBank', emoji: '🏦', type: 'kit_main', value: 8_000_000, duration: '2 anos' },
  { id: 'ps2', sponsor: 'TechCorp', emoji: '💻', type: 'official_partner', value: 3_500_000, duration: '1 ano' },
  { id: 'ps3', sponsor: 'SportsFuel', emoji: '⚡', type: 'kit_sleeve', value: 2_000_000, duration: '1 ano' },
  { id: 'ps4', sponsor: 'AirMax Travel', emoji: '✈️', type: 'training_kit', value: 1_500_000, duration: '2 anos' },
  { id: 'ps5', sponsor: 'MegaBet365', emoji: '🎰', type: 'official_partner', value: 5_000_000, duration: '3 anos' },
]

export default function FinancesPage() {
  const supabase = createClient()
  const { club, setClub } = useGameStore()
  const [sponsorships, setSponsorships] = useState<Sponsorship[]>([])
  const [players, setPlayers] = useState<Array<{ name: string; weekly_wage: number; position: string }>>([])
  const [loading, setLoading] = useState(true)
  const [acceptingId, setAcceptingId] = useState<string | null>(null)
  const [pendingOffers] = useState<PendingOffer[]>(POTENTIAL_SPONSORS)

  useEffect(() => { if (club) loadData() }, [club])

  async function loadData() {
    const [spRes, plRes] = await Promise.all([
      supabase.from('sponsorships').select('*').eq('club_id', club?.id).eq('status', 'active'),
      supabase.from('players').select('name,weekly_wage,position').eq('club_id', club?.id).order('weekly_wage', { ascending: false }),
    ])
    setSponsorships((spRes.data ?? []) as Sponsorship[])
    setPlayers((plRes.data ?? []) as typeof players)
    setLoading(false)
  }

  const acceptSponsor = async (offer: PendingOffer) => {
    if (!club) return
    setAcceptingId(offer.id)

    const startDate = new Date().toISOString().split('T')[0]
    const endDate = new Date()
    endDate.setFullYear(endDate.getFullYear() + parseInt(offer.duration))
    const endDateStr = endDate.toISOString().split('T')[0]

    await supabase.from('sponsorships').insert({
      club_id: club.id,
      sponsor_name: offer.sponsor,
      sponsor_logo_emoji: offer.emoji,
      type: offer.type,
      annual_value: offer.value,
      start_date: startDate,
      end_date: endDateStr,
      status: 'active',
    })

    // Add to club budget
    const newBudget = club.budget + offer.value
    await supabase.from('clubs').update({ budget: newBudget }).eq('id', club.id)
    setClub({ ...club, budget: newBudget })

    await supabase.from('news').insert({
      headline: `${club.name} fecha acordo com ${offer.sponsor}`,
      content: `${club.name} anunciou parceria com ${offer.sponsor}. O acordo vai render ${formatCurrency(offer.value)} ao clube por temporada durante ${offer.duration}.`,
      type: 'sponsorship',
      importance: 7,
      club_id: club.id,
    })

    toast.success(`Acordo com ${offer.sponsor} firmado!`)
    loadData()
    setAcceptingId(null)
  }

  const totalSponsorship = sponsorships.reduce((s, sp) => s + sp.annual_value, 0)
  const totalWages = players.reduce((s, p) => s + p.weekly_wage * 52, 0)

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Carregando finanças...</div>

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <h1 className="text-2xl font-bold text-white">Finanças</h1>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Orçamento', value: formatCurrency(club?.budget ?? 0), color: '#22c55e' },
          { label: 'Patrocínios/ano', value: formatCurrency(totalSponsorship), color: '#3b82f6' },
          { label: 'Salários/ano', value: formatCurrency(totalWages), color: '#f59e0b' },
          { label: 'Balanço', value: formatCurrency(totalSponsorship - totalWages), color: totalSponsorship > totalWages ? '#22c55e' : '#ef4444' },
        ].map(({ label, value, color }) => (
          <div key={label} className="rounded-xl p-4" style={{ background: '#162032', border: '1px solid #243447' }}>
            <div className="text-xs text-slate-500 mb-1">{label}</div>
            <div className="text-lg font-bold" style={{ color }}>{value}</div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {/* Active sponsorships */}
        <div className="rounded-xl" style={{ background: '#162032', border: '1px solid #243447' }}>
          <div className="p-4 border-b" style={{ borderColor: '#243447' }}>
            <span className="text-sm font-semibold text-white">Patrocinadores Ativos</span>
          </div>
          <div className="p-3 space-y-2">
            {sponsorships.length === 0 ? (
              <div className="text-center py-6 text-slate-500 text-sm">Nenhum patrocinador</div>
            ) : (
              sponsorships.map(sp => (
                <div key={sp.id} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: '#0f1923' }}>
                  <span className="text-2xl">{sp.sponsor_logo_emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-white">{sp.sponsor_name}</div>
                    <div className="text-xs text-slate-500">{SPONSOR_TYPES[sp.type] ?? sp.type}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-green-400">{formatCurrency(sp.annual_value)}</div>
                    <div className="text-xs text-slate-500">por ano</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Potential sponsors */}
        <div className="rounded-xl" style={{ background: '#162032', border: '1px solid #243447' }}>
          <div className="p-4 border-b" style={{ borderColor: '#243447' }}>
            <span className="text-sm font-semibold text-white">Propostas de Patrocínio</span>
          </div>
          <div className="p-3 space-y-2">
            {pendingOffers.map(offer => {
              const alreadySigned = sponsorships.some(s => s.sponsor_name === offer.sponsor)
              return (
                <div key={offer.id} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: '#0f1923' }}>
                  <span className="text-2xl">{offer.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-white">{offer.sponsor}</div>
                    <div className="text-xs text-slate-500">{SPONSOR_TYPES[offer.type] ?? offer.type} · {offer.duration}</div>
                  </div>
                  <div className="text-right flex flex-col items-end gap-1">
                    <div className="text-sm font-bold text-green-400">{formatCurrency(offer.value)}/ano</div>
                    {alreadySigned ? (
                      <span className="text-xs text-slate-500">Assinado</span>
                    ) : (
                      <button onClick={() => acceptSponsor(offer)} disabled={acceptingId === offer.id}
                        className="text-xs px-2 py-1 rounded font-semibold transition-all disabled:opacity-50"
                        style={{ background: '#22c55e', color: '#000' }}>
                        {acceptingId === offer.id ? '...' : 'Aceitar'}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Top wages */}
      <div className="rounded-xl" style={{ background: '#162032', border: '1px solid #243447' }}>
        <div className="p-4 border-b" style={{ borderColor: '#243447' }}>
          <span className="text-sm font-semibold text-white">Top Salários</span>
        </div>
        <div className="divide-y" style={{ borderColor: '#1c2b3a' }}>
          {players.slice(0, 10).map((p, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-2.5">
              <span className="text-xs text-slate-600 w-5 font-bold">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <span className="text-sm text-white truncate">{p.name}</span>
                <span className="text-xs text-slate-500 ml-2">{p.position}</span>
              </div>
              <span className="text-sm font-bold text-white">{formatCurrency(p.weekly_wage)}/sem</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
