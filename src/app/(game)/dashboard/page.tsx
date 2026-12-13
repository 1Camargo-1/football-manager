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
        <div className="animate-pulse flex flex-col items-center gap-3">
          <div className="text-4xl">⚽</div>
          <div className="text-slate-400 text-sm">Carregando...</div>
        </div>
      </div>
    )
  }

  const formGuide = recentResults.slice(0, 5).map(r =>
    r.scored > r.conceded ? 'W' : r.scored === r.conceded ? 'D' : 'L'
  )

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-2xl" style={{
        background: 'linear-gradient(135deg, #071525 0%, #0d1f35 50%, #122840 100%)',
        border: '1px solid #1a3348',
      }}>
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 40px, #22c55e 40px, #22c55e 41px), repeating-linear-gradient(90deg, transparent, transparent 40px, #22c55e 40px, #22c55e 41px)',
        }} />
        <div className="absolute inset-0" style={{
          background: 'radial-gradient(ellipse at 80% 50%, rgba(34,197,94,0.06) 0%, transparent 70%)',
        }} />
        <div className="relative flex items-center justify-between p-6">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-black tracking-widest uppercase px-2 py-0.5 rounded" style={{ background: 'rgba(34,197,94,0.15)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.25)' }}>
                Temporada Ativa
              </span>
              <span className="text-xs text-slate-500">{formatShortDate(currentDate)}</span>
            </div>
            <h1 className="text-3xl font-black text-white tracking-tight leading-none">{club?.name}</h1>
            <div className="flex items-center gap-4 mt-3">
              <div className="flex items-center gap-2">
                <Trophy size={13} className="text-yellow-400" />
                <span className="text-sm font-bold text-white">{standing ? `${standing.position}º Lugar` : '—'}</span>
                <span className="text-xs text-slate-400">· {standing?.points ?? 0} pts</span>
              </div>
              {formGuide.length > 0 && (
                <div className="flex items-center gap-1">
                  <span className="text-xs text-slate-500 mr-1">Forma</span>
                  {formGuide.map((r, i) => (
                    <span key={i} className="w-5 h-5 text-xs font-black flex items-center justify-center rounded-sm" style={{
                      background: r === 'W' ? 'rgba(34,197,94,0.25)' : r === 'D' ? 'rgba(100,116,139,0.25)' : 'rgba(239,68,68,0.25)',
                      color: r === 'W' ? '#22c55e' : r === 'D' ? '#94a3b8' : '#ef4444',
                    }}>{r}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="text-7xl opacity-70 select-none ml-6">{club?.logo_emoji}</div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { icon: Trophy, label: 'POSIÇÃO', value: standing ? `${standing.position}º` : '—', sub: `${standing?.points ?? 0} pontos`, color: '#f59e0b' },
          { icon: Calendar, label: 'PRÓXIMO JOGO', value: nextMatch ? formatShortDate(nextMatch.match_date) : 'N/A', sub: nextMatch?.competition ?? 'Sem jogos', color: '#3b82f6' },
          { icon: Users, label: 'ELENCO', value: String(squadStats?.total ?? '—'), sub: `Média ${squadStats?.avgRating ?? '—'}`, color: '#8b5cf6' },
          { icon: TrendingUp, label: 'ORÇAMENTO', value: formatCurrency(club?.budget ?? 0), sub: 'disponível', color: '#22c55e' },
        ].map(({ icon: Icon, label, value, sub, color }) => (
          <div key={label} className="rounded-xl p-4 relative overflow-hidden" style={{ background: '#0e1c2e', border: '1px solid #1a3045' }}>
            <div className="absolute top-0 right-0 w-16 h-16 rounded-full opacity-10" style={{ background: color, transform: 'translate(25%, -25%)' }} />
            <div className="flex items-center gap-2 mb-3">
              <Icon size={13} style={{ color }} />
              <span className="text-xs font-black tracking-widest uppercase" style={{ color: '#3d5a73' }}>{label}</span>
            </div>
            <div className="text-xl font-black text-white leading-none">{value}</div>
            <div className="text-xs mt-1" style={{ color: '#4a6480' }}>{sub}</div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {/* Left 2/3: next match + recent results */}
        <div className="md:col-span-2 space-y-4">
          {/* Next match */}
          <div className="rounded-xl overflow-hidden" style={{ background: '#0e1c2e', border: '1px solid #1a3045' }}>
            <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid #1a3045' }}>
              <div className="flex items-center gap-2">
                <div className="w-1 h-4 rounded-full" style={{ background: '#22c55e' }} />
                <span className="text-xs font-black tracking-widest uppercase text-white">Próximo Confronto</span>
              </div>
              <Link href="/calendar" className="text-xs flex items-center gap-1 hover:text-green-400 transition-colors" style={{ color: '#3d5a73' }}>
                Calendário <ChevronRight size={11} />
              </Link>
            </div>
            <div className="p-5">
              {nextMatch ? (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-bold tracking-wide" style={{ color: '#3d5a73' }}>{nextMatch.competition}</span>
                    <span className="text-xs px-2 py-0.5 rounded font-bold" style={{ background: '#132033', color: '#4a7a9b' }}>{nextMatch.round_name} · {formatShortDate(nextMatch.match_date)}</span>
                  </div>
                  <div className="flex items-center">
                    <div className="flex-1 text-center space-y-2">
                      <div className="text-5xl">{nextMatch.isHome ? club?.logo_emoji : nextMatch.opponent.logo_emoji}</div>
                      <div className="text-sm font-black text-white">{nextMatch.isHome ? (club?.short_name ?? club?.name) : nextMatch.opponent.name}</div>
                      <div className="text-xs font-bold tracking-wide" style={{ color: nextMatch.isHome ? '#22c55e' : '#64748b' }}>
                        {nextMatch.isHome ? '🏠 CASA' : '✈ FORA'}
                      </div>
                    </div>
                    <div className="flex flex-col items-center px-6 gap-1">
                      <span className="text-xs font-black tracking-widest" style={{ color: '#1e3348' }}>VS</span>
                      <div className="w-px h-10" style={{ background: 'linear-gradient(to bottom, transparent, #1a3045, transparent)' }} />
                    </div>
                    <div className="flex-1 text-center space-y-2">
                      <div className="text-5xl">{!nextMatch.isHome ? club?.logo_emoji : nextMatch.opponent.logo_emoji}</div>
                      <div className="text-sm font-black text-white">{!nextMatch.isHome ? (club?.short_name ?? club?.name) : nextMatch.opponent.name}</div>
                      <div className="text-xs font-bold tracking-wide" style={{ color: !nextMatch.isHome ? '#22c55e' : '#64748b' }}>
                        {!nextMatch.isHome ? '🏠 CASA' : '✈ FORA'}
                      </div>
                    </div>
                  </div>
                  <Link
                    href={`/match/${nextMatch.id}`}
                  className="w-full mt-5 py-3 rounded-xl text-sm font-black tracking-wide flex items-center justify-center gap-2 transition-all hover:brightness-110 active:scale-98"
                  style={{ background: 'linear-gradient(135deg, #16a34a, #22c55e)', color: '#000', boxShadow: '0 4px 15px rgba(34,197,94,0.3)' }}
                >
                  ⚽ JOGAR PARTIDA <ArrowRight size={14} />
                </Link>
                </>
              ) : (
                <div className="text-center py-8 text-slate-600">Nenhum jogo agendado</div>
              )}
            </div>
          </div>

          {/* Recent results */}
          <div className="rounded-xl overflow-hidden" style={{ background: '#0e1c2e', border: '1px solid #1a3045' }}>
            <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid #1a3045' }}>
              <div className="flex items-center gap-2">
                <div className="w-1 h-4 rounded-full" style={{ background: '#3b82f6' }} />
                <span className="text-xs font-black tracking-widest uppercase text-white">Resultados Recentes</span>
              </div>
            </div>
            <div className="p-2">
              {recentResults.length === 0 ? (
                <div className="text-center py-6 text-sm" style={{ color: '#2a4055' }}>Nenhuma partida disputada</div>
              ) : (
                <div>
                  {recentResults.map(r => {
                    const res = r.scored > r.conceded ? 'W' : r.scored === r.conceded ? 'D' : 'L'
                    const resColor = res === 'W' ? '#22c55e' : res === 'D' ? '#94a3b8' : '#ef4444'
                    const resBg = res === 'W' ? 'rgba(34,197,94,0.1)' : res === 'D' ? 'rgba(100,116,139,0.1)' : 'rgba(239,68,68,0.1)'
                    return (
                      <div key={r.id} className="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors hover:bg-white/[0.03]">
                        <span className="w-6 h-6 text-xs font-black flex items-center justify-center rounded flex-shrink-0" style={{ background: resBg, color: resColor }}>{res}</span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-white truncate">vs {r.opponent}</div>
                          <div className="text-xs mt-0.5" style={{ color: '#3d5a73' }}>{formatShortDate(r.date)} · {r.isHome ? 'Casa' : 'Fora'}</div>
                        </div>
                        <div className="text-base font-black tabular-nums" style={{ color: resColor }}>{r.scored}–{r.conceded}</div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right 1/3: News */}
        <div className="rounded-xl overflow-hidden flex flex-col" style={{ background: '#0e1c2e', border: '1px solid #1a3045' }}>
          <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid #1a3045' }}>
            <div className="flex items-center gap-2">
              <div className="w-1 h-4 rounded-full" style={{ background: '#f59e0b' }} />
              <span className="text-xs font-black tracking-widest uppercase text-white">Manchetes</span>
            </div>
            <Link href="/news" className="text-xs flex items-center gap-1 hover:text-yellow-400 transition-colors" style={{ color: '#3d5a73' }}>
              Todas <ChevronRight size={11} />
            </Link>
          </div>
          <div className="flex-1">
            {recentNews.length === 0 ? (
              <div className="text-center py-8 text-sm" style={{ color: '#2a4055' }}>Nenhuma notícia</div>
            ) : (
              <div>
                {recentNews.map((n, i) => {
                  const icon = n.type === 'match' ? '⚽' : n.type === 'transfer' ? '🔄' : n.type === 'manager' ? '👔' : n.type === 'finance' ? '💰' : '📰'
                  const tagColor = n.type === 'match' ? '#22c55e' : n.type === 'transfer' ? '#3b82f6' : n.type === 'manager' ? '#f59e0b' : '#8b5cf6'
                  return (
                    <Link key={n.id} href="/news" className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-white/[0.03]" style={{ borderBottom: i < recentNews.length - 1 ? '1px solid #111f2e' : undefined }}>
                      <span className="text-base flex-shrink-0 mt-0.5">{icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-black tracking-wide uppercase mb-1" style={{ color: tagColor }}>{n.type ?? 'geral'}</div>
                        <div className="text-sm text-white leading-snug line-clamp-2">{n.headline}</div>
                        <div className="text-xs mt-1" style={{ color: '#2a4055' }}>{formatShortDate(n.published_at)}</div>
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
