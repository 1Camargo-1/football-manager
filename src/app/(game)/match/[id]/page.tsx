'use client'
import { useState, useEffect, useRef, use } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useGameStore } from '@/lib/store'
import { simulateLiveMatch } from '@/lib/game/engine'
import type { MatchEvent, MatchData } from '@/types/game'

export default function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: matchId } = use(params)
  const router = useRouter()
  const supabase = createClient()
  const { club } = useGameStore()

  const [match, setMatch] = useState<{
    id: number; home_club_id: number; away_club_id: number; home_score: number; away_score: number;
    status: string; round_name: string; match_date: string; competition_season_id: number;
    home_club: { id: number; name: string; short_name: string; logo_emoji: string; stadium_name: string };
    away_club: { id: number; name: string; short_name: string; logo_emoji: string };
  } | null>(null)
  const [homePlayers, setHomePlayers] = useState<Array<{ id: number; name: string; position: string; overall: number }>>([])
  const [awayPlayers, setAwayPlayers] = useState<Array<{ id: number; name: string; position: string; overall: number }>>([])
  const [liveEvents, setLiveEvents] = useState<MatchEvent[]>([])
  const [currentMinute, setCurrentMinute] = useState(0)
  const [liveHome, setLiveHome] = useState(0)
  const [liveAway, setLiveAway] = useState(0)
  const [gameState, setGameState] = useState<'pregame' | 'live' | 'halftime' | 'fulltime'>('pregame')
  const [loading, setLoading] = useState(true)
  const [possession, setPossession] = useState(50)
  const [shots, setShots] = useState({ home: 0, away: 0 })
  const stopRef = useRef<(() => void) | null>(null)
  const eventsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    loadMatch()
    return () => { stopRef.current?.() }
  }, [matchId])

  async function loadMatch() {
    const { data } = await supabase.from('matches')
      .select('*, home_club:clubs!home_club_id(*), away_club:clubs!away_club_id(*)')
      .eq('id', matchId)
      .single()

    setMatch(data)

    if (data) {
      const [h, a] = await Promise.all([
        supabase.from('players').select('id,name,position,overall').eq('club_id', data.home_club_id).order('overall', { ascending: false }).limit(11),
        supabase.from('players').select('id,name,position,overall').eq('club_id', data.away_club_id).order('overall', { ascending: false }).limit(11),
      ])
      setHomePlayers(h.data ?? [])
      setAwayPlayers(a.data ?? [])

      if (data.status === 'completed' && data.match_data) {
        const md = data.match_data as MatchData
        setLiveEvents(md.events ?? [])
        setLiveHome(data.home_score)
        setLiveAway(data.away_score)
        setCurrentMinute(90)
        setGameState('fulltime')
        const poss = md.stats?.possession
        setPossession(Array.isArray(poss) ? poss[0] : 50)
        const shotsArr = md.stats?.shots
        setShots({ home: Array.isArray(shotsArr) ? shotsArr[0] : 0, away: Array.isArray(shotsArr) ? shotsArr[1] : 0 })
      }
    }
    setLoading(false)
  }

  const startMatch = () => {
    if (!match) return
    setGameState('live')
    setLiveEvents([])
    setCurrentMinute(0)
    setLiveHome(0)
    setLiveAway(0)

    const homeRating = homePlayers.reduce((s, p) => s + p.overall, 0) / homePlayers.length || 70
    const awayRating = awayPlayers.reduce((s, p) => s + p.overall, 0) / awayPlayers.length || 70

    const stop = simulateLiveMatch(
      { homeRating, awayRating, matchId: match.id },
      (event: MatchEvent, minute: number, homeScore: number, awayScore: number) => {
        setCurrentMinute(minute)
        setLiveHome(homeScore)
        setLiveAway(awayScore)
        setLiveEvents(prev => [event, ...prev].slice(0, 50))
        setPossession(45 + Math.round(Math.random() * 10))
        if (event.type === 'goal' || event.type === 'chance') {
          setShots(prev => ({
            home: prev.home + (event.clubId === match.home_club_id ? 1 : 0),
            away: prev.away + (event.clubId === match.away_club_id ? 1 : 0),
          }))
        }

        if (minute === 45) setGameState('halftime')
      },
      async (finalHomeScore: number, finalAwayScore: number, matchData: MatchData) => {
        setGameState('fulltime')
        setCurrentMinute(90)
        await fetch('/api/game/match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            matchId: match.id,
            managerClubId: club?.id,
            precomputed: { homeScore: finalHomeScore, awayScore: finalAwayScore, matchData },
          }),
        })
        setLiveHome(finalHomeScore)
        setLiveAway(finalAwayScore)
      }
    )
    stopRef.current = stop
  }

  const isUserHome = club?.id === match?.home_club_id
  const isUserAway = club?.id === match?.away_club_id

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Carregando partida...</div>
  if (!match) return <div className="text-center py-12 text-slate-400">Partida não encontrada</div>

  const getEventIcon = (type: MatchEvent['type']) => {
    switch (type) {
      case 'goal': return '⚽'
      case 'own_goal': return '⚽'
      case 'penalty': return '⚽'
      case 'yellow_card': return '🟨'
      case 'red_card': return '🟥'
      case 'substitution': return '🔄'
      case 'chance': return '🎯'
      case 'save': return '🧤'
      default: return '⚡'
    }
  }

  const getEventColor = (type: MatchEvent['type']) => {
    switch (type) {
      case 'goal': return '#22c55e'
      case 'penalty': return '#22c55e'
      case 'yellow_card': return '#f59e0b'
      case 'red_card': return '#ef4444'
      default: return '#64748b'
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Match Header */}
      <div className="rounded-2xl overflow-hidden" style={{ background: '#162032', border: '1px solid #243447' }}>
        {/* Competition bar */}
        <div className="px-5 py-2.5 text-center text-xs text-slate-500" style={{ background: '#0f1923' }}>
          {match.round_name} · {match.match_date}
        </div>

        {/* Score */}
        <div className="p-6">
          <div className="flex items-center gap-4">
            {/* Home Team */}
            <div className="flex-1 text-center">
              <div className="text-4xl mb-2">{match.home_club.logo_emoji}</div>
              <div className="text-sm font-semibold text-white">{match.home_club.short_name}</div>
              {isUserHome && <div className="text-xs text-green-400 mt-0.5">Seu clube</div>}
            </div>

            {/* Score */}
            <div className="flex flex-col items-center gap-1">
              <div className="text-4xl font-black text-white font-number flex items-center gap-3">
                <span style={{ color: liveHome > liveAway ? '#22c55e' : liveHome < liveAway ? '#ef4444' : '#fff' }}>{liveHome}</span>
                <span className="text-slate-600 text-2xl">-</span>
                <span style={{ color: liveAway > liveHome ? '#22c55e' : liveAway < liveHome ? '#ef4444' : '#fff' }}>{liveAway}</span>
              </div>
              <div className="text-xs font-medium px-3 py-1 rounded-full" style={{
                background: gameState === 'live' ? 'rgba(34,197,94,0.15)' : 'rgba(100,116,139,0.15)',
                color: gameState === 'live' ? '#22c55e' : '#64748b',
              }}>
                {gameState === 'pregame' ? 'Pré-jogo' : gameState === 'live' ? `${currentMinute}'` : gameState === 'halftime' ? 'Intervalo' : 'Encerrado'}
              </div>
            </div>

            {/* Away Team */}
            <div className="flex-1 text-center">
              <div className="text-4xl mb-2">{match.away_club.logo_emoji}</div>
              <div className="text-sm font-semibold text-white">{match.away_club.short_name}</div>
              {isUserAway && <div className="text-xs text-green-400 mt-0.5">Seu clube</div>}
            </div>
          </div>

          {/* Possession bar */}
          {gameState !== 'pregame' && (
            <div className="mt-4">
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Posse {possession}%</span>
                <span>{100 - possession}%</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: '#243447' }}>
                <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${possession}%`, background: '#22c55e' }} />
              </div>
            </div>
          )}

          {/* Stats row */}
          {gameState !== 'pregame' && (
            <div className="grid grid-cols-3 gap-2 mt-4">
              {[
                { label: 'Chutes', home: shots.home, away: shots.away },
              ].map(stat => (
                <div key={stat.label} className="rounded-lg p-2 text-center" style={{ background: '#0f1923' }}>
                  <div className="text-xs text-slate-500 mb-1">{stat.label}</div>
                  <div className="flex items-center justify-center gap-2 text-sm font-bold text-white">
                    <span>{stat.home}</span>
                    <span className="text-slate-600">-</span>
                    <span>{stat.away}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action button */}
        {gameState === 'pregame' && (
          <div className="px-5 pb-5">
            <button
              onClick={startMatch}
              className="w-full py-3 rounded-xl font-bold text-sm"
              style={{ background: '#22c55e', color: '#000' }}
            >
              ▶ Iniciar Partida
            </button>
          </div>
        )}

        {gameState === 'fulltime' && (
          <div className="px-5 pb-5 flex gap-3">
            <button
              onClick={() => router.push('/calendar')}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-400 hover:text-white transition-colors"
              style={{ background: '#0f1923', border: '1px solid #243447' }}
            >
              Calendário
            </button>
            <button
              onClick={() => router.push('/dashboard')}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all"
              style={{ background: '#22c55e', color: '#000' }}
            >
              Dashboard
            </button>
          </div>
        )}
      </div>

      {/* Lineups */}
      {gameState === 'pregame' && (
        <div className="grid grid-cols-2 gap-4">
          {[
            { club: match.home_club, players: homePlayers },
            { club: match.away_club, players: awayPlayers },
          ].map(({ club: c, players }) => (
            <div key={c.id} className="rounded-xl p-4" style={{ background: '#162032', border: '1px solid #243447' }}>
              <div className="flex items-center gap-2 mb-3">
                <span className="text-lg">{c.logo_emoji}</span>
                <span className="text-sm font-semibold text-white">{c.short_name}</span>
              </div>
              <div className="space-y-1">
                {players.map(p => (
                  <div key={p.id} className="flex items-center gap-2 text-xs py-0.5">
                    <span className="text-slate-600 w-6 font-bold">{p.overall}</span>
                    <span className="text-white flex-1 truncate">{p.name}</span>
                    <span className="text-slate-500">{p.position}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Live Event Feed */}
      {(gameState === 'live' || gameState === 'halftime' || gameState === 'fulltime') && liveEvents.length > 0 && (
        <div className="rounded-xl" style={{ background: '#162032', border: '1px solid #243447' }}>
          <div className="p-4 border-b" style={{ borderColor: '#243447' }}>
            <span className="text-sm font-semibold text-white">Eventos da Partida</span>
          </div>
          <div ref={eventsRef} className="max-h-80 overflow-y-auto divide-y" style={{ borderColor: '#1c2b3a' }}>
            {liveEvents.map((event, i) => (
              <div key={i} className={`flex items-center gap-3 px-4 py-2.5 ${event.type === 'goal' ? 'goal-pop' : ''}`}
                style={event.type === 'goal' ? { background: 'rgba(34,197,94,0.05)' } : {}}>
                <span className="text-xs font-bold text-slate-500 w-8 font-number">{event.minute}&apos;</span>
                <span className="text-base">{getEventIcon(event.type)}</span>
                <div className="flex-1 min-w-0">
                  <span className="text-sm text-white">{event.playerName}</span>
                  {event.clubId === match.home_club_id ? (
                    <span className="text-xs text-slate-500 ml-2">{match.home_club.short_name}</span>
                  ) : (
                    <span className="text-xs text-slate-500 ml-2">{match.away_club.short_name}</span>
                  )}
                </div>
                {(event.type === 'goal' || event.type === 'penalty') && (
                  <span className="text-xs font-bold" style={{ color: getEventColor(event.type) }}>
                    {liveHome}-{liveAway}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
