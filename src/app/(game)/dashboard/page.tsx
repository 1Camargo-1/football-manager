'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useGameStore } from '@/lib/store'
import { formatCurrency, formatShortDate, getMatchResult } from '@/lib/utils'
import { TrendingUp, Calendar, Users, Trophy, ArrowRight, ChevronRight } from 'lucide-react'

export default function DashboardPage() {
  const router = useRouter()
  const supabase = createClient()
  const { club, manager, currentDate, setManager, setClub, setSeason } = useGameStore()

  const [loading, setLoading] = useState(true)
  const [nextMatch, setNextMatch] = useState<{
    id: number; match_date: string; round_name: string;
    opponent: { name: string; logo_emoji: string }; isHome: boolean;
    competition: string;
  } | null>(null)
  const [recentResults, setRecentResults] = useState<Array<{
    id: number; date: string; opponent: string; scored: number; conceded: number; isHome: boolean; competition: string;
  }>>([])
  const [standing, setStanding] = useState<{ position: number; points: number; played: number } | null>(null)
  const [recentNews, setRecentNews] = useState<Array<{ id: number; headline: string; published_at: string; type: string }>>([])
  const [squadStats, setSquadStats] = useState<{ total: number; avgRating: number; injured: number } | null>(null)

  useEffect(() => {
    if (!club) {
      checkAuth()
    } else {
      loadDashboard()
    }
  }, [club])

  async function checkAuth() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/'); return }

    const { data: managerData } = await supabase.from('managers').select('*').eq('user_id', user.id).single()
    if (!managerData) { router.push('/setup'); return }

    const { data: clubData } = await supabase.from('clubs').select('*').eq('id', managerData.current_club_id).single()
    setManager(managerData)
    setClub(clubData)
  }

  async function loadDashboard() {
    if (!club) return
    setLoading(true)

    try {
      const [matchesRes, newsRes, playersRes] = await Promise.all([
        supabase.from('matches')
          .select('*, competition_season:competition_seasons(competition:competitions(name))')
          .or(`home_club_id.eq.${club.id},away_club_id.eq.${club.id}`)
          .order('match_date', { ascending: true })
          .limit(10),
        supabase.from('news').select('*').or(`club_id.eq.${club.id},club_id.is.null`).order('published_at', { ascending: false }).limit(5),
        supabase.from('players').select('id,overall,injured').eq('club_id', club.id),
      ])

      const matches = matchesRes.data ?? []

      const upcoming = matches.find(m => m.status === 'scheduled')
      if (upcoming) {
        const isHome = upcoming.home_club_id === club.id
        const { data: opponent } = await supabase.from('clubs').select('name,logo_emoji').eq('id', isHome ? upcoming.away_club_id : upcoming.home_club_id).single()
        setNextMatch({
          id: upcoming.id,
          match_date: upcoming.match_date,
          round_name: upcoming.round_name,
          opponent: opponent ?? { name: 'Desconhecido', logo_emoji: '⚽' },
          isHome,
          competition: upcoming.competition_season?.competition?.name ?? 'Liga',
        })
      }

      const completed = matches.filter(m => m.status === 'completed').slice(-5)
      const resultsWithOpponents = await Promise.all(completed.map(async m => {
        const isHome = m.home_club_id === club.id
        const opponentId = isHome ? m.away_club_id : m.home_club_id
        const { data: opp } = await supabase.from('clubs').select('name').eq('id', opponentId).single()
        return {
          id: m.id,
          date: m.match_date,
          opponent: opp?.name ?? 'Desconhecido',
          scored: isHome ? m.home_score : m.away_score,
          conceded: isHome ? m.away_score : m.home_score,
          isHome,
          competition: m.competition_season?.competition?.name ?? 'Liga',
        }
      }))
      setRecentResults(resultsWithOpponents.reverse())

      setRecentNews(newsRes.data ?? [])

      const players = playersRes.data ?? []
      setSquadStats({
        total: players.length,
        avgRating: players.length ? Math.round(players.reduce((s, p) => s + p.overall, 0) / players.length) : 0,
        injured: players.filter(p => p.injured).length,
      })

      // Get standing in main league
      const { data: compSeason } = await supabase
        .from('competition_seasons')
        .select('id')
        .eq('competition_id', club.competition_id)
        .single()

      if (compSeason) {
        const { data: allStandings } = await supabase
          .from('standings')
          .select('*')
          .eq('competition_season_id', compSeason.id)
          .order('points', { ascending: false })
          .order('goals_for', { ascending: false })

        const myStanding = allStandings?.find(s => s.club_id === club.id)
        const position = allStandings?.findIndex(s => s.club_id === club.id) ?? -1
        if (myStanding) {
          setStanding({ position: position + 1, points: myStanding.points, played: myStanding.played })
        }
      }
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">Carregando...</div>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">{club?.name}</h1>
          <p className="text-slate-400 text-sm mt-0.5">{formatShortDate(currentDate)} · Temporada ativa</p>
        </div>
        <div className="text-2xl">{club?.logo_emoji}</div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { icon: Trophy, label: 'Posição', value: standing ? `${standing.position}º` : '-', sub: `${standing?.points ?? 0} pts` },
          { icon: Calendar, label: 'Próximo jogo', value: nextMatch ? formatShortDate(nextMatch.match_date) : 'N/A', sub: nextMatch?.competition ?? '' },
          { icon: Users, label: 'Elenco', value: squadStats?.total ?? '-', sub: `Média ${squadStats?.avgRating ?? '-'}` },
          { icon: TrendingUp, label: 'Orçamento', value: formatCurrency(club?.budget ?? 0), sub: 'disponível' },
        ].map(({ icon: Icon, label, value, sub }) => (
          <div key={label} className="rounded-xl p-4" style={{ background: '#162032', border: '1px solid #243447' }}>
            <div className="flex items-center gap-2 mb-2">
              <Icon size={14} className="text-slate-500" />
              <span className="text-xs text-slate-500">{label}</span>
            </div>
            <div className="text-xl font-bold text-white">{value}</div>
            <div className="text-xs text-slate-500 mt-0.5">{sub}</div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Next match */}
        <div className="rounded-xl" style={{ background: '#162032', border: '1px solid #243447' }}>
          <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: '#243447' }}>
            <span className="text-sm font-semibold text-white">Próximo Jogo</span>
            <Link href="/calendar" className="text-xs text-slate-400 hover:text-green-400 flex items-center gap-1">
              Ver calendário <ChevronRight size={12} />
            </Link>
          </div>
          <div className="p-4">
            {nextMatch ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-slate-400">{nextMatch.competition} · {nextMatch.round_name}</div>
                  <div className="text-sm text-slate-400">{formatShortDate(nextMatch.match_date)}</div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex-1 text-center">
                    <div className="text-2xl mb-1">{nextMatch.isHome ? club?.logo_emoji : nextMatch.opponent.logo_emoji}</div>
                    <div className="text-sm font-semibold text-white">{nextMatch.isHome ? club?.short_name : nextMatch.opponent.name}</div>
                    {nextMatch.isHome && <div className="text-xs text-green-400 mt-0.5">Casa</div>}
                  </div>
                  <div className="text-slate-600 font-bold text-lg">VS</div>
                  <div className="flex-1 text-center">
                    <div className="text-2xl mb-1">{!nextMatch.isHome ? club?.logo_emoji : nextMatch.opponent.logo_emoji}</div>
                    <div className="text-sm font-semibold text-white">{!nextMatch.isHome ? club?.short_name : nextMatch.opponent.name}</div>
                    {!nextMatch.isHome && <div className="text-xs text-slate-400 mt-0.5">Fora</div>}
                  </div>
                </div>
                <Link
                  href={`/match/${nextMatch.id}`}
                  className="w-full py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  style={{ background: '#22c55e', color: '#000' }}
                >
                  Jogar Partida <ArrowRight size={14} />
                </Link>
              </div>
            ) : (
              <div className="text-center py-6 text-slate-500">Nenhum jogo agendado</div>
            )}
          </div>
        </div>

        {/* Recent results */}
        <div className="rounded-xl" style={{ background: '#162032', border: '1px solid #243447' }}>
          <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: '#243447' }}>
            <span className="text-sm font-semibold text-white">Resultados Recentes</span>
          </div>
          <div className="p-2">
            {recentResults.length === 0 ? (
              <div className="text-center py-6 text-slate-500 text-sm">Nenhuma partida disputada</div>
            ) : (
              <div className="space-y-1">
                {recentResults.map(r => {
                  const result = r.scored > r.conceded ? 'W' : r.scored === r.conceded ? 'D' : 'L'
                  return (
                    <div key={r.id} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 transition-colors">
                      <span className={`text-xs font-bold w-5 h-5 flex items-center justify-center rounded ${
                        result === 'W' ? 'result-w' : result === 'D' ? 'result-d' : 'result-l'
                      }`}>{result}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-white truncate">vs {r.opponent}</div>
                        <div className="text-xs text-slate-500">{formatShortDate(r.date)} · {r.isHome ? 'Casa' : 'Fora'}</div>
                      </div>
                      <div className="text-sm font-bold text-white font-number">{r.scored}-{r.conceded}</div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* News */}
      <div className="rounded-xl" style={{ background: '#162032', border: '1px solid #243447' }}>
        <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: '#243447' }}>
          <span className="text-sm font-semibold text-white">Últimas Notícias</span>
          <Link href="/news" className="text-xs text-slate-400 hover:text-green-400 flex items-center gap-1">
            Ver todas <ChevronRight size={12} />
          </Link>
        </div>
        <div className="divide-y" style={{ borderColor: '#1c2b3a' }}>
          {recentNews.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-sm">Nenhuma notícia</div>
          ) : (
            recentNews.map(n => (
              <Link key={n.id} href="/news" className="flex items-start gap-3 p-4 hover:bg-white/5 transition-colors">
                <div className={`mt-0.5 text-xs px-2 py-1 rounded-full font-medium flex-shrink-0 ${
                  n.type === 'match' ? 'result-w' : n.type === 'transfer' ? 'bg-blue-500/20 text-blue-400 border border-blue-400/30' : 'bg-slate-500/20 text-slate-400 border border-slate-400/30'
                }`}>
                  {n.type === 'match' ? '⚽' : n.type === 'transfer' ? '🔄' : n.type === 'manager' ? '👔' : '📰'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-white leading-snug">{n.headline}</div>
                  <div className="text-xs text-slate-500 mt-1">{formatShortDate(n.published_at)}</div>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
