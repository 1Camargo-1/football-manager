'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useGameStore } from '@/lib/store'
import { formatDate } from '@/lib/utils'
import toast from 'react-hot-toast'

type JobOffer = {
  id: number; club_id: number; contract_length: number; annual_salary: number; message: string;
  status: string; created_at: string; offering_club: { name: string; logo_emoji: string; reputation: number }
}

export default function InboxPage() {
  const supabase = createClient()
  const { club, manager } = useGameStore()
  const [jobOffers, setJobOffers] = useState<JobOffer[]>([])
  const [loading, setLoading] = useState(true)
  const [responding, setResponding] = useState<number | null>(null)

  useEffect(() => { if (manager) loadOffers() }, [manager])

  async function loadOffers() {
    const { data } = await supabase.from('manager_job_offers')
      .select('*, offering_club:clubs!club_id(name,logo_emoji,reputation)')
      .eq('manager_id', manager?.id)
      .order('created_at', { ascending: false })
    setJobOffers((data ?? []) as JobOffer[])
    setLoading(false)
  }

  const respond = async (offerId: number, accept: boolean) => {
    setResponding(offerId)
    const offer = jobOffers.find(o => o.id === offerId)
    if (!offer) return

    await supabase.from('manager_job_offers').update({
      status: accept ? 'accepted' : 'rejected',
    }).eq('id', offerId)

    if (accept) {
      // Move manager to new club
      await supabase.from('managers').update({ current_club_id: offer.club_id }).eq('id', manager?.id)
      toast.success(`Você aceitou o cargo no ${offer.offering_club.name}!`)
      window.location.reload()
    } else {
      toast.success('Oferta recusada')
      loadOffers()
    }
    setResponding(null)
  }

  // Generate a random job offer for demo
  const generateOffer = async () => {
    if (!manager) return
    // Pick a random club
    const { data: clubs } = await supabase.from('clubs').select('id,name,logo_emoji,reputation').neq('id', club?.id).limit(50)
    const randomClub = clubs?.[Math.floor(Math.random() * (clubs?.length ?? 0))]
    if (!randomClub) return

    await supabase.from('manager_job_offers').insert({
      manager_id: manager.id,
      club_id: randomClub.id,
      contract_length: [1, 2, 3][Math.floor(Math.random() * 3)],
      annual_salary: 500_000 + Math.random() * 2_000_000,
      message: `${randomClub.name} gostaria de tê-lo como nosso novo treinador. Acreditamos que você é o perfil ideal para liderar nosso projeto.`,
      status: 'pending',
    })
    toast.success('Nova proposta recebida!')
    loadOffers()
  }

  const pending = jobOffers.filter(o => o.status === 'pending')
  const history = jobOffers.filter(o => o.status !== 'pending')

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Carregando...</div>

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Caixa de Entrada</h1>
        <button onClick={generateOffer} className="text-xs px-3 py-1.5 rounded-lg text-slate-400 hover:text-white transition-colors"
          style={{ background: '#162032', border: '1px solid #243447' }}>
          + Simular Proposta
        </button>
      </div>

      {/* Pending offers */}
      {pending.length > 0 && (
        <div className="space-y-3">
          <div className="text-sm font-semibold text-white">Propostas Pendentes</div>
          {pending.map(offer => (
            <div key={offer.id} className="rounded-xl p-5 space-y-4" style={{ background: '#162032', border: '1px solid #22c55e' }}>
              <div className="flex items-start gap-3">
                <span className="text-3xl">{offer.offering_club.logo_emoji}</span>
                <div className="flex-1">
                  <div className="text-base font-bold text-white">{offer.offering_club.name}</div>
                  <div className="text-xs text-slate-500">Reputação {offer.offering_club.reputation}/100 · {formatDate(offer.created_at)}</div>
                </div>
                <span className="text-xs px-2 py-1 rounded" style={{ background: 'rgba(34,197,94,0.15)', color: '#22c55e' }}>Nova</span>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">&ldquo;{offer.message}&rdquo;</p>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg p-2.5" style={{ background: '#0f1923' }}>
                  <div className="text-xs text-slate-500">Duração do contrato</div>
                  <div className="text-sm font-bold text-white mt-0.5">{offer.contract_length} ano{offer.contract_length > 1 ? 's' : ''}</div>
                </div>
                <div className="rounded-lg p-2.5" style={{ background: '#0f1923' }}>
                  <div className="text-xs text-slate-500">Salário anual</div>
                  <div className="text-sm font-bold text-white mt-0.5">€{(offer.annual_salary / 1_000_000).toFixed(1)}M</div>
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={() => respond(offer.id, false)} disabled={responding === offer.id}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all"
                  style={{ background: '#0f1923', border: '1px solid #243447', color: '#94a3b8' }}>
                  Recusar
                </button>
                <button onClick={() => respond(offer.id, true)} disabled={responding === offer.id}
                  className="flex-1 py-2.5 rounded-xl text-sm font-bold transition-all disabled:opacity-50"
                  style={{ background: '#22c55e', color: '#000' }}>
                  {responding === offer.id ? '...' : 'Aceitar'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {pending.length === 0 && (
        <div className="rounded-xl p-8 text-center" style={{ background: '#162032', border: '1px solid #243447' }}>
          <div className="text-3xl mb-3">📬</div>
          <div className="text-sm text-slate-400">Nenhuma proposta pendente.</div>
          <div className="text-xs text-slate-600 mt-1">Faça bom trabalho e os clubes virão atrás de você!</div>
        </div>
      )}

      {/* History */}
      {history.length > 0 && (
        <div className="space-y-2">
          <div className="text-sm font-semibold text-slate-500">Histórico</div>
          {history.map(offer => (
            <div key={offer.id} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: '#162032', border: '1px solid #243447' }}>
              <span className="text-xl">{offer.offering_club.logo_emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-white">{offer.offering_club.name}</div>
                <div className="text-xs text-slate-500">{formatDate(offer.created_at)}</div>
              </div>
              <span className={`text-xs font-medium px-2 py-1 rounded-full ${offer.status === 'accepted' ? 'result-w' : 'result-l'}`}>
                {offer.status === 'accepted' ? 'Aceito' : 'Recusado'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
