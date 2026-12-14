'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useGameStore } from '@/lib/store'
import { formatCurrency, formatShortDate } from '@/lib/utils'
import { ArrowRight, ChevronRight } from 'lucide-react'

export default function DashboardPage() {
  const router = useRouter()
  const supabase = createClient()
  const { club, manager, currentDate, setManager, setClub } = useGameStore()

  const [loading, setLoading] = useState(true)
  const [nextMatch, setNextMatch] = useState<{
    id: number; match_date: string; round_name: string;
    opponent: { name: string; logo_emoji: string }; isHome: boolean; competition: string;
  } | null>(null)
  const [recentResults, setRecentResults] = useState<Array<{
    id: number; date: string; opponent: string; scored: number; conceded: number; isHome: boolean;
  }>>([])
  const [standing, setStanding] = useState<{ position: number; points: number; played: number } | null>(null)
  const [recentNews, setRecentNews] = useState<Array<{ id: number; headline: string; published_at: string; type: string }>>([])
  const [squadStats, setSquadStats] = useState<{ total: number; avgRating: number } | null>(null)

  useEffect(() => {
    if (!club) checkAuth()
    else loadDashboard()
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
          .limit(20),
        supabase.from('news').select('*').or(`club_id.eq.${club.id},club_id.is.null`).order('published_at', { ascending: false }).limit(6),
        supabase.from('players').select('id,overall').eq('club_id', club.id),
      ])

      const matches = matchesRes.data ?? []
      const upcoming = matches.find(m => m.status === 'scheduled')
      if (upcoming) {
        const isHome = upcoming.home_club_id === club.id
        const { data: opponent } = await supabase.from('clubs').select('name,logo_emoji').eq('id', isHome ? upcoming.away_club_id : upcoming.home_club_id).single()
        setNextMatch({ id: upcoming.id, match_date: upcoming.match_date, round_name: upcoming.round_name, opponent: opponent ?? { name: 'Adversário', logo_emoji: '⚽' }, isHome, competition: upcoming.competition_season?.competition?.name ?? 'Liga' })
      }

      const completed = matches.filter(m => m.status === 'completed').slice(-5)
      const resultsWithOpp = await Promise.all(completed.map(async m => {
        const isHome = m.home_club_id === club.id
        const { data: opp } = await supabase.from('clubs').select('name').eq('id', isHome ? m.away_club_id : m.home_club_id).single()
        return { id: m.id, date: m.match_date, opponent: opp?.name ?? '?', scored: isHome ? m.home_score : m.away_score, conceded: isHome ? m.away_score : m.home_score, isHome }
      }))
      setRecentResults(resultsWithOpp.reverse())
      setRecentNews(newsRes.data ?? [])

      const players = playersRes.data ?? []
      setSquadStats({ total: players.length, avgRating: players.length ? Math.round(players.reduce((s, p) => s + p.overall, 0) / players.length) : 0 })

      const { data: compSeason } = await supabase.from('competition_seasons').select('id').eq('competition_id', club.competition_id).single()
      if (compSeason) {
        const { data: standings } = await supabase.from('standings').select('*').eq('competition_season_id', compSeason.id).order('points', { ascending: false }).order('goals_for', { ascending: false })
        const idx = standings?.findIndex(s => s.club_id === club.id) ?? -1
        const mine = standings?.[idx]
        if (mine) setStanding({ position: idx + 1, points: mine.points, played: mine.played })
      }
    } finally {
      setLoading(false)
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-screen">
      <div className="text-center">
        <div className="text-5xl animate-pulse mb-4">⚽</div>
        <div className="text-sm font-bold tracking-widest uppercase" style={{ color: '#1e3348' }}>Carregando</div>
      </div>
    </div>
  )

  const form = recentResults.slice(0, 5).map(r => r.scored > r.conceded ? 'V' : r.scored === r.conceded ? 'E' : 'D')

  // Stat cards data
  const stats = [
    { label: 'POS', value: standing ? `${standing.position}º` : '—', sub: `${standing?.points ?? 0} pts`, color: '#fbbf24', icon: '🏆' },
    { label: 'JOG', value: standing?.played ?? 0, sub: 'disputados', color: '#60a5fa', icon: '📅' },
    { label: 'OVR', value: squadStats?.avgRating ?? '—', sub: 'média elenco', color: '#a78bfa', icon: '👥' },
    { label: 'ORÇ', value: formatCurrency(club?.budget ?? 0), sub: 'disponível', color: '#00e676', icon: '💰' },
  ]

  return (
    <div className="max-w-7xl mx-auto space-y-4 pb-6">

      {/* ── HERO BANNER ── EA FC style: dark + pitch overlay + club badge */}
      <div className="relative overflow-hidden rounded-2xl" style={{
        background: 'linear-gradient(135deg, #04090f 0%, #071320 60%, #09182b 100%)',
        border: '1px solid #0a1e30',
        minHeight: 140,
      }}>
        {/* Subtle pitch lines */}
        <svg className="absolute inset-0 w-full h-full opacity-[0.04]" viewBox="0 0 400 140" preserveAspectRatio="xMidYMid slice">
          <g stroke="#00e676" fill="none" strokeWidth="0.5">
            <line x1="0" y1="70" x2="400" y2="70" />
            <ellipse cx="200" cy="70" rx="40" ry="35" />
            <line x1="0" y1="0" x2="400" y2="0" />
            <line x1="0" y1="140" x2="400" y2="140" />
            <rect x="150" y="0" width="100" height="30" />
            <rect x="170" y="0" width="60" height="12" />
          </g>
        </svg>
        {/* Radial glow */}
        <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 15% 50%, rgba(0,230,118,0.07) 0%, transparent 60%)' }} />

        <div className="relative flex items-center px-6 py-5 gap-5">
          {/* Club badge - large */}
          <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-5xl flex-shrink-0"
            style={{ background: 'rgba(0,230,118,0.06)', border: '1.5px solid rgba(0,230,118,0.15)', boxShadow: '0 0 30px rgba(0,230,118,0.1)' }}>
            {club?.logo_emoji}
          </div>

          <div className="flex-1">
            {/* Season badge */}
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-black tracking-widest uppercase px-2 py-0.5 rounded"
                style={{ background: 'rgba(0,230,118,0.12)', color: '#00e676', border: '1px solid rgba(0,230,118,0.2)' }}>
                Temporada Ativa
              </span>
              <span className="text-xs" style={{ color: '#1e3348' }}>{formatShortDate(currentDate)}</span>
            </div>

            <h1 className="text-4xl font-black text-white tracking-tight leading-none uppercase"
              style={{ textShadow: '0 2px 20px rgba(0,230,118,0.15)' }}>
              {club?.name}
            </h1>

            <div className="flex items-center gap-4 mt-3">
              <div className="flex items-center gap-1.5">
                <span className="text-xs" style={{ color: '#1e3348' }}>Treinador</span>
                <span className="text-xs font-bold text-white">{manager?.name}</span>
              </div>
              <div className="w-px h-3" style={{ background: '#0d1f2e' }} />
              <div className="flex items-center gap-1.5">
                <span className="text-xs" style={{ color: '#1e3348' }}>Forma</span>
                <div className="flex gap-1">
                  {form.length > 0 ? form.map((r, i) => (
                    <span key={i} className="w-5 h-5 text-xs font-black flex items-center justify-center rounded"
                      style={{ background: r === 'V' ? 'rgba(0,230,118,0.2)' : r === 'E' ? 'rgba(100,116,139,0.2)' : 'rgba(239,68,68,0.2)', color: r === 'V' ? '#00e676' : r === 'E' ? '#94a3b8' : '#ef4444' }}>
                      {r}
                    </span>
                  )) : <span className="text-xs" style={{ color: '#1e3348' }}>—</span>}
                </div>
              </div>
            </div>
          </div>

          {/* Position circle */}
          {standing && (
            <div className="flex-shrink-0 text-center">
              <div className="w-16 h-16 rounded-full flex flex-col items-center justify-center"
                style={{ background: 'rgba(251,191,36,0.08)', border: '2px solid rgba(251,191,36,0.3)' }}>
                <div className="text-2xl font-black" style={{ color: '#fbbf24', lineHeight: 1 }}>{standing.position}º</div>
              </div>
              <div className="text-xs mt-1 font-bold" style={{ color: '#1e3348' }}>{standing.points} pts</div>
            </div>
          )}
        </div>
      </div>

      {/* ── STAT CARDS ── EA FC style rating tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map(s => (
          <div key={s.label} className="rounded-xl p-4 relative overflow-hidden"
            style={{ background: '#060d14', border: '1px solid #0a1825' }}>
            <div className="absolute -top-4 -right-4 text-5xl opacity-10 select-none">{s.icon}</div>
            <div className="text-xs font-black tracking-[0.15em] uppercase mb-2" style={{ color: '#1e3348' }}>{s.label}</div>
            <div className="text-2xl font-black leading-none" style={{ color: s.color }}>{s.value}</div>
            <div className="text-xs mt-1" style={{ color: '#1e3348' }}>{s.sub}</div>
            <div className="absolute bottom-0 left-0 w-full h-0.5 opacity-40" style={{ background: `linear-gradient(90deg, ${s.color}, transparent)` }} />
          </div>
        ))}
      </div>

      {/* ── MAIN GRID ── */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Left 2/3 */}
        <div className="lg:col-span-2 space-y-4">
          {/* NEXT MATCH - EA FC preview card */}
          <div className="rounded-2xl overflow-hidden" style={{ background: '#060d14', border: '1px solid #0a1825' }}>
            <div className="flex items-center justify-between px-4 py-2.5" style={{ background: '#040a10', borderBottom: '1px solid #0a1825' }}>
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-5 rounded-full" style={{ background: '#00e676' }} />
                <span className="text-xs font-black tracking-widest uppercase text-white">Próximo Confronto</span>
              </div>
              <Link href="/calendar" className="text-xs flex items-center gap-1 transition-colors" style={{ color: '#1e3348' }}>
                Ver calendário <ChevronRight size={11} />
              </Link>
            </div>

            <div className="p-6">
              {nextMatch ? (
                <>
                  {/* Competition badge */}
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-xs font-black px-2 py-1 rounded" style={{ background: 'rgba(96,165,250,0.1)', color: '#60a5fa', border: '1px solid rgba(96,165,250,0.2)' }}>
                      {nextMatch.competition}
                    </span>
                    <span className="text-xs font-bold" style={{ color: '#1e3348' }}>
                      {nextMatch.round_name} · {formatShortDate(nextMatch.match_date)}
                    </span>
                  </div>

                  {/* Teams row */}
                  <div className="flex items-center gap-4">
                    {/* Home team */}
                    <div className="flex-1 text-center space-y-2">
                      <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-4xl"
                        style={{ background: nextMatch.isHome ? 'rgba(0,230,118,0.08)' : 'rgba(255,255,255,0.03)', border: `1.5px solid ${nextMatch.isHome ? 'rgba(0,230,118,0.2)' : '#0a1825'}` }}>
                        {nextMatch.isHome ? club?.logo_emoji : nextMatch.opponent.logo_emoji}
                      </div>
                      <div className="text-sm font-black text-white leading-tight">
                        {nextMatch.isHome ? (club?.short_name ?? club?.name) : nextMatch.opponent.name}
                      </div>
                      <div className="text-xs font-black tracking-wide" style={{ color: nextMatch.isHome ? '#00e676' : '#1e3348' }}>
                        {nextMatch.isHome ? '🏠 CASA' : '✈ FORA'}
                      </div>
                    </div>

                    {/* VS divider */}
                    <div className="flex flex-col items-center gap-1 px-2">
                      <div className="text-sm font-black tracking-widest" style={{ color: '#0a1825' }}>VS</div>
                      <div className="w-px h-12" style={{ background: 'linear-gradient(to bottom, transparent, #0d1f2e 50%, transparent)' }} />
                    </div>

                    {/* Away team */}
                    <div className="flex-1 text-center space-y-2">
                      <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-4xl"
                        style={{ background: !nextMatch.isHome ? 'rgba(0,230,118,0.08)' : 'rgba(255,255,255,0.03)', border: `1.5px solid ${!nextMatch.isHome ? 'rgba(0,230,118,0.2)' : '#0a1825'}` }}>
                        {!nextMatch.isHome ? club?.logo_emoji : nextMatch.opponent.logo_emoji}
                      </div>
                      <div className="text-sm font-black text-white leading-tight">
                        {!nextMatch.isHome ? (club?.short_name ?? club?.name) : nextMatch.opponent.name}
                      </div>
                      <div className="text-xs font-black tracking-wide" style={{ color: !nextMatch.isHome ? '#00e676' : '#1e3348' }}>
                        {!nextMatch.isHome ? '🏠 CASA' : '✈ FORA'}
                      </div>
                    </div>
                  </div>

                  {/* Play button */}
                  <Link href={`/match/${nextMatch.id}`}
                    className="mt-6 w-full py-3.5 rounded-xl flex items-center justify-center gap-2 font-black text-sm tracking-wide transition-all hover:brightness-110 active:scale-[0.98]"
                    style={{ background: 'linear-gradient(135deg, #00b848, #00e676)', color: '#000', boxShadow: '0 6px 20px rgba(0,230,118,0.3)' }}>
                    ⚽ JOGAR PARTIDA <ArrowRight size={15} />
                  </Link>
                </>
              ) : (
                <div className="text-center py-10" style={{ color: '#1e3348' }}>Nenhuma partida agendada</div>
              )}
            </div>
          </div>

          {/* RECENT RESULTS */}
          <div className="rounded-2xl overflow-hidden" style={{ background: '#060d14', border: '1px solid #0a1825' }}>
            <div className="flex items-center px-4 py-2.5" style={{ background: '#040a10', borderBottom: '1px solid #0a1825' }}>
              <span className="w-1.5 h-5 rounded-full mr-2" style={{ background: '#3b82f6' }} />
              <span className="text-xs font-black tracking-widest uppercase text-white">Resultados Recentes</span>
            </div>
            <div>
              {recentResults.length === 0 ? (
                <div className="text-center py-8 text-xs font-bold tracking-widest uppercase" style={{ color: '#0d1f2e' }}>
                  Nenhuma partida disputada
                </div>
              ) : recentResults.map((r, i) => {
                const res = r.scored > r.conceded ? 'V' : r.scored === r.conceded ? 'E' : 'D'
                const col = res === 'V' ? '#00e676' : res === 'E' ? '#94a3b8' : '#ef4444'
                const bg = res === 'V' ? 'rgba(0,230,118,0.08)' : res === 'E' ? 'rgba(100,116,139,0.08)' : 'rgba(239,68,68,0.08)'
                return (
                  <div key={r.id} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.02]"
                    style={{ borderBottom: i < recentResults.length - 1 ? '1px solid #060d14' : undefined }}>
                    {/* Result badge */}
                    <div className="w-7 h-7 rounded flex items-center justify-center text-xs font-black flex-shrink-0"
                      style={{ background: bg, color: col }}>
                      {res}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-white truncate">vs {r.opponent}</div>
                      <div className="text-xs mt-0.5" style={{ color: '#1e3348' }}>
                        {formatShortDate(r.date)} · {r.isHome ? 'Casa' : 'Fora'}
                      </div>
                    </div>
                    <div className="text-lg font-black tabular-nums" style={{ color: col }}>
                      {r.scored}–{r.conceded}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Right 1/3: NEWS */}
        <div className="rounded-2xl overflow-hidden flex flex-col" style={{ background: '#060d14', border: '1px solid #0a1825' }}>
          <div className="flex items-center justify-between px-4 py-2.5" style={{ background: '#040a10', borderBottom: '1px solid #0a1825' }}>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-5 rounded-full" style={{ background: '#fbbf24' }} />
              <span className="text-xs font-black tracking-widest uppercase text-white">Manchetes</span>
            </div>
            <Link href="/news" className="text-xs flex items-center gap-1" style={{ color: '#1e3348' }}>
              Todas <ChevronRight size={11} />
            </Link>
          </div>
          <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: 'none' }}>
            {recentNews.length === 0 ? (
              <div className="text-center py-10 text-xs font-bold tracking-widest uppercase" style={{ color: '#0d1f2e' }}>
                Sem notícias
              </div>
            ) : recentNews.map((n, i) => {
              const typeColor: Record<string, string> = {
                match: '#00e676', transfer: '#60a5fa', manager: '#fbbf24',
                finance: '#a78bfa', press: '#f97316', injury: '#ef4444',
              }
              const col = typeColor[n.type] ?? '#94a3b8'
              return (
                <Link key={n.id} href="/news"
                  className="flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.02]"
                  style={{ borderBottom: i < recentNews.length - 1 ? '1px solid #060d14' : undefined }}>
                  <div className="w-1 self-stretch rounded-full flex-shrink-0" style={{ background: col, opacity: 0.6 }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-black tracking-wide uppercase mb-1" style={{ color: col }}>
                      {n.type ?? 'Geral'}
                    </div>
                    <div className="text-sm font-semibold text-white leading-snug line-clamp-2">{n.headline}</div>
                    <div className="text-xs mt-1.5" style={{ color: '#0d1f2e' }}>{formatShortDate(n.published_at)}</div>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
