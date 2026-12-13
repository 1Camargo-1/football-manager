'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useGameStore } from '@/lib/store'
import { formatShortDate } from '@/lib/utils'

type MatchRow = {
  id: number; match_date: string; round_name: string; status: string;
  home_score: number; away_score: number; home_club_id: number; away_club_id: number;
  home_club: { name: string; short_name: string; logo_emoji: string };
  away_club: { name: string; short_name: string; logo_emoji: string };
  competition_season: { competition: { name: string; short_name: string } };
}

export default function CalendarPage() {
  const supabase = createClient()
  const { club } = useGameStore()
  const [matches, setMatches] = useState<MatchRow[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'upcoming' | 'completed' | 'all'>('upcoming')

  useEffect(() => { if (club) loadMatches() }, [club, filter])

  async function loadMatches() {
    if (!club) return
    let query = supabase
      .from('matches')
      .select('*, home_club:clubs!home_club_id(name,short_name,logo_emoji), away_club:clubs!away_club_id(name,short_name,logo_emoji), competition_season:competition_seasons(competition:competitions(name,short_name))')
      .or(`home_club_id.eq.${club.id},away_club_id.eq.${club.id}`)
      .order('match_date', { ascending: true })
      .limit(50)

    if (filter === 'upcoming') query = query.eq('status', 'scheduled')
    if (filter === 'completed') query = query.eq('status', 'completed')

    const { data } = await query
    setMatches((data ?? []) as MatchRow[])
    setLoading(false)
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Carregando calendário...</div>

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Calendário</h1>
        <div className="flex gap-1 p-1 rounded-lg" style={{ background: '#162032' }}>
          {(['upcoming', 'completed', 'all'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-all ${filter === f ? 'text-black' : 'text-slate-500 hover:text-slate-300'}`}
              style={filter === f ? { background: '#22c55e' } : {}}>
              {f === 'upcoming' ? 'Próximos' : f === 'completed' ? 'Disputados' : 'Todos'}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {matches.length === 0 ? (
          <div className="text-center py-16 text-slate-500">Nenhuma partida encontrada</div>
        ) : (
          matches.map(m => {
            const isHome = m.home_club_id === club?.id
            const opponent = isHome ? m.away_club : m.home_club
            const myScore = isHome ? m.home_score : m.away_score
            const theirScore = isHome ? m.away_score : m.home_score
            const result = m.status === 'completed' ? (myScore > theirScore ? 'W' : myScore === theirScore ? 'D' : 'L') : null

            return (
              <Link key={m.id} href={`/match/${m.id}`}
                className="flex items-center gap-4 p-4 rounded-xl transition-all hover:bg-white/5"
                style={{ background: '#162032', border: '1px solid #243447' }}>
                <div className="text-center w-12 flex-shrink-0">
                  <div className="text-xs font-semibold text-slate-400">{formatShortDate(m.match_date)}</div>
                </div>

                <div className="flex-1 min-w-0 flex items-center gap-3">
                  <span className="text-xl">{isHome ? club?.logo_emoji : opponent.logo_emoji}</span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">
                      {isHome ? 'Casa' : 'Fora'} vs {opponent.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {m.competition_season?.competition?.short_name} · {m.round_name}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {m.status === 'completed' && result ? (
                    <>
                      <span className="text-sm font-bold text-white font-number">{myScore}-{theirScore}</span>
                      <span className={`text-xs font-bold w-5 h-5 flex items-center justify-center rounded ${
                        result === 'W' ? 'result-w' : result === 'D' ? 'result-d' : 'result-l'
                      }`}>{result}</span>
                    </>
                  ) : (
                    <span className="text-xs px-2 py-1 rounded" style={{ background: '#243447', color: '#64748b' }}>Ag.</span>
                  )}
                </div>
              </Link>
            )
          })
        )}
      </div>
    </div>
  )
}
