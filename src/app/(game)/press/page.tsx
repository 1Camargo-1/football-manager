'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useGameStore } from '@/lib/store'
import { generatePressConferenceResponses, generateManagerNews } from '@/lib/game/newsGenerator'
import toast from 'react-hot-toast'

type Question = { id: string; question: string; category: string }

const QUESTIONS: Question[] = [
  { id: 'q1', question: 'Como você avalia o momento da equipe?', category: 'Desempenho' },
  { id: 'q2', question: 'Quais são seus objetivos para esta temporada?', category: 'Objetivos' },
  { id: 'q3', question: 'Como está o ambiente no vestiário?', category: 'Vestiário' },
  { id: 'q4', question: 'Você está satisfeito com o plantel?', category: 'Elenco' },
  { id: 'q5', question: 'Como você vê o próximo confronto?', category: 'Próximo jogo' },
  { id: 'q6', question: 'O que você espera da torcida?', category: 'Torcida' },
  { id: 'q7', question: 'Há possibilidade de reforços?', category: 'Mercado' },
  { id: 'q8', question: 'Como está a preparação física do time?', category: 'Preparação' },
]

export default function PressPage() {
  const supabase = createClient()
  const { club, manager } = useGameStore()
  const [answered, setAnswered] = useState<Record<string, string>>({})
  const [lastConference, setLastConference] = useState<string | null>(null)
  const [posting, setPosting] = useState(false)
  const [standingPos, setStandingPos] = useState<number | null>(null)

  useEffect(() => {
    if (club) loadData()
  }, [club])

  async function loadData() {
    const { data: news } = await supabase.from('news').select('published_at').eq('type', 'press').eq('club_id', club?.id).order('published_at', { ascending: false }).limit(1)
    if (news?.[0]) setLastConference(news[0].published_at)

    const { data: compSeason } = await supabase.from('competition_seasons').select('id').eq('competition_id', club?.competition_id).single()
    if (compSeason) {
      const { data: standings } = await supabase.from('standings').select('*').eq('competition_season_id', compSeason.id).order('points', { ascending: false })
      const pos = standings?.findIndex(s => s.club_id === club?.id)
      if (pos !== undefined) setStandingPos(pos + 1)
    }
  }

  const handleAnswer = (questionId: string, answer: string) => {
    setAnswered(prev => ({ ...prev, [questionId]: answer }))
  }

  const publishConference = async () => {
    if (!club || !manager) return
    setPosting(true)

    const responses = generatePressConferenceResponses({
      managerName: manager.name,
      clubName: club.name,
      standing: standingPos ?? 5,
      answers: Object.values(answered),
    })

    const content = Object.entries(answered).map(([qId, _]) => {
      const q = QUESTIONS.find(q => q.id === qId)
      const response = responses[qId] ?? 'Sem comentários adicionais.'
      return `📰 Jornalista: "${q?.question}"\n\n${manager.name}: "${response}"`
    }).join('\n\n---\n\n')

    await supabase.from('news').insert({
      headline: `Coletiva: ${manager.name} fala sobre a situação do ${club.name}`,
      content: content || 'O treinador respondeu perguntas da imprensa.',
      type: 'press',
      importance: 6,
      club_id: club.id,
    })

    toast.success('Coletiva publicada!')
    setAnswered({})
    setLastConference(new Date().toISOString())
    setPosting(false)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Coletiva de Imprensa</h1>
        {lastConference && (
          <span className="text-xs text-slate-500">Última: {new Date(lastConference).toLocaleDateString('pt-BR')}</span>
        )}
      </div>

      <div className="rounded-xl p-4" style={{ background: '#162032', border: '1px solid #243447' }}>
        <div className="flex items-center gap-3 mb-2">
          <span className="text-2xl">{club?.logo_emoji}</span>
          <div>
            <div className="text-sm font-bold text-white">{manager?.name}</div>
            <div className="text-xs text-slate-500">Treinador do {club?.name}</div>
          </div>
        </div>
        <div className="text-xs text-slate-400">
          Responda às perguntas dos jornalistas. Suas respostas serão publicadas como notícia.
        </div>
      </div>

      <div className="space-y-3">
        {QUESTIONS.map(q => {
          const responses = generatePressConferenceResponses({
            managerName: manager?.name ?? '',
            clubName: club?.name ?? '',
            standing: standingPos ?? 5,
            answers: [],
          })
          const autoAnswer = responses[q.id] ?? ''

          return (
            <div key={q.id} className="rounded-xl p-4" style={{ background: '#162032', border: `1px solid ${answered[q.id] ? '#22c55e' : '#243447'}` }}>
              <div className="flex items-start gap-3 mb-3">
                <span className="text-xs px-2 py-1 rounded flex-shrink-0" style={{ background: '#243447', color: '#64748b' }}>{q.category}</span>
                <div className="text-sm text-white leading-snug">🎤 &ldquo;{q.question}&rdquo;</div>
              </div>

              {answered[q.id] ? (
                <div className="relative">
                  <div className="text-sm text-green-400 p-3 rounded-lg" style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)' }}>
                    &ldquo;{answered[q.id]}&rdquo;
                  </div>
                  <button onClick={() => { const { [q.id]: _, ...rest } = answered; setAnswered(rest) }}
                    className="absolute top-2 right-2 text-xs text-slate-500 hover:text-slate-300">✕</button>
                </div>
              ) : (
                <div className="space-y-2">
                  <button onClick={() => handleAnswer(q.id, autoAnswer)}
                    className="w-full text-left p-3 rounded-lg text-sm text-slate-300 transition-all hover:bg-white/5"
                    style={{ background: '#0f1923', border: '1px solid #243447' }}>
                    <span className="text-xs text-slate-500 block mb-1">Sugestão:</span>
                    &ldquo;{autoAnswer}&rdquo;
                  </button>
                  <button onClick={() => handleAnswer(q.id, 'Prefiro não comentar no momento.')}
                    className="text-xs text-slate-500 hover:text-slate-300 transition-colors">
                    Sem comentários
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <button
        onClick={publishConference}
        disabled={posting || Object.keys(answered).length === 0}
        className="w-full py-3 rounded-xl font-bold text-sm transition-all disabled:opacity-30"
        style={{ background: '#22c55e', color: '#000' }}
      >
        {posting ? '⏳ Publicando...' : `📢 Publicar Coletiva (${Object.keys(answered).length}/${QUESTIONS.length} respostas)`}
      </button>
    </div>
  )
}
