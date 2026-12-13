'use client'
import { use, useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useGameStore } from '@/lib/store'
import { simulateLiveMatch } from '@/lib/game/engine'
import type { MatchEvent, MatchData } from '@/types/game'

interface PlayerInfo { id: number; name: string; position: string; number: number; overall?: number }
interface BallPos { x: number; y: number }
interface PlayerDot { id: number; x: number; y: number; name: string; number: number; isHome: boolean }

const FORMATIONS: Record<string, Array<[number, number]>> = {
  '4-4-2': [[50,88],[15,70],[35,70],[65,70],[85,70],[15,50],[35,50],[65,50],[85,50],[35,20],[65,20]],
  '4-3-3': [[50,88],[15,70],[35,70],[65,70],[85,70],[30,52],[50,45],[70,52],[20,18],[50,20],[80,18]],
  '4-5-1': [[50,88],[15,70],[35,70],[65,70],[85,70],[10,50],[28,50],[50,45],[72,50],[90,50],[50,15]],
  '3-5-2': [[50,88],[28,72],[50,70],[72,72],[15,50],[35,50],[50,42],[65,50],[85,50],[35,18],[65,18]],
  '5-3-2': [[50,88],[8,72],[28,72],[50,70],[72,72],[92,72],[25,48],[50,42],[75,48],[35,18],[65,18]],
}

function buildPositions(players: PlayerInfo[], formation: string, isHome: boolean): PlayerDot[] {
  const coords = FORMATIONS[formation] ?? FORMATIONS['4-4-2']
  const gk = players[0]
  return [
    { id: gk?.id ?? -1, x: 50, y: isHome ? 90 : 10, name: gk?.name ?? 'GK', number: gk?.number ?? 1, isHome },
    ...coords.map((c, i) => {
      const p = players[i + 1]
      return {
        id: p?.id ?? -(i + 2),
        x: isHome ? c[0] : 100 - c[0],
        y: isHome ? c[1] : 100 - c[1],
        name: p?.name ?? `#${i + 2}`,
        number: p?.number ?? i + 2,
        isHome,
      }
    }),
  ]
}

function clampCoord(v: number) { return Math.max(5, Math.min(95, v)) }

function PitchSVG({ homeDots, awayDots, ball, lastEvent, homeColor, awayColor }: {
  homeDots: PlayerDot[]; awayDots: PlayerDot[]; ball: BallPos; lastEvent: MatchEvent | null; homeColor: string; awayColor: string
}) {
  return (
    <svg viewBox="0 0 100 130" className="w-full h-full" style={{ background: '#1a4f2e' }}>
      {/* pitch */}
      <rect x="2" y="2" width="96" height="126" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="0.4"/>
      <line x1="2" y1="65" x2="98" y2="65" stroke="rgba(255,255,255,0.3)" strokeWidth="0.3"/>
      <circle cx="50" cy="65" r="9.15" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="0.3"/>
      <circle cx="50" cy="65" r="0.5" fill="rgba(255,255,255,0.4)"/>
      {/* penalty areas */}
      <rect x="22.5" y="2" width="55" height="20" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="0.3"/>
      <rect x="22.5" y="108" width="55" height="20" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="0.3"/>
      {/* goal boxes */}
      <rect x="36.8" y="2" width="26.4" height="6" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="0.3"/>
      <rect x="36.8" y="122" width="26.4" height="6" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="0.3"/>
      {/* goals */}
      <rect x="43" y="0" width="14" height="2" fill="rgba(255,255,255,0.15)" stroke="rgba(255,255,255,0.4)" strokeWidth="0.3"/>
      <rect x="43" y="128" width="14" height="2" fill="rgba(255,255,255,0.15)" stroke="rgba(255,255,255,0.4)" strokeWidth="0.3"/>
      {/* stripe pattern */}
      {[12,24,36,48,60,72,84].map(x => (
        <rect key={x} x={x} y="2" width="10" height="126" fill="rgba(0,0,0,0.04)"/>
      ))}
      {/* players */}
      {homeDots.map(d => (
        <g key={`h-${d.id}`} transform={`translate(${d.x},${d.y})`}>
          <circle r="2.8" fill={homeColor} stroke="white" strokeWidth="0.5"/>
          <text y="0.9" textAnchor="middle" fontSize="2" fill="white" fontWeight="bold">{d.number}</text>
          <text y="5.5" textAnchor="middle" fontSize="1.6" fill="rgba(255,255,255,0.9)">{d.name.split(' ').pop()?.slice(0, 8)}</text>
        </g>
      ))}
      {awayDots.map(d => (
        <g key={`a-${d.id}`} transform={`translate(${d.x},${d.y})`}>
          <circle r="2.8" fill={awayColor} stroke="white" strokeWidth="0.5"/>
          <text y="0.9" textAnchor="middle" fontSize="2" fill="white" fontWeight="bold">{d.number}</text>
          <text y="5.5" textAnchor="middle" fontSize="1.6" fill="rgba(255,255,255,0.9)">{d.name.split(' ').pop()?.slice(0, 8)}</text>
        </g>
      ))}
      {/* ball */}
      <circle cx={ball.x} cy={ball.y} r="1.5" fill="white" stroke="#aaa" strokeWidth="0.3">
        <animate attributeName="r" values="1.5;1.9;1.5" dur="0.7s" repeatCount="indefinite"/>
      </circle>
      {/* goal flash */}
      {lastEvent?.type === 'goal' && (
        <text x="50" y="65" textAnchor="middle" fontSize="7" fill="#FFD700" fontWeight="bold">GOOOL! ⚽</text>
      )}
      {lastEvent?.type === 'yellow_card' && (
        <text x="50" y="65" textAnchor="middle" fontSize="5" fill="#EAB308" fontWeight="bold">🟨 AMARELO</text>
      )}
    </svg>
  )
}

export default function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const matchId = parseInt(id)
  const router = useRouter()
  const { club } = useGameStore()

  const [match, setMatch] = useState<Record<string, unknown> | null>(null)
  const [status, setStatus] = useState<'loading' | 'playing' | 'finished'>('loading')
  const [minute, setMinute] = useState(0)
  const [homeScore, setHomeScore] = useState(0)
  const [awayScore, setAwayScore] = useState(0)
  const [events, setEvents] = useState<MatchEvent[]>([])
  const [ball, setBall] = useState<BallPos>({ x: 50, y: 65 })
  const [homeDots, setHomeDots] = useState<PlayerDot[]>([])
  const [awayDots, setAwayDots] = useState<PlayerDot[]>([])
  const [homePlayers, setHomePlayers] = useState<PlayerInfo[]>([])
  const [awayPlayers, setAwayPlayers] = useState<PlayerInfo[]>([])
  const [lastEvent, setLastEvent] = useState<MatchEvent | null>(null)
  const [showSubs, setShowSubs] = useState(false)
  const [showInstructions, setShowInstructions] = useState(false)
  const [subsUsed, setSubsUsed] = useState(0)
  const [tacticalInstruction, setTacticalInstruction] = useState<string | null>(null)
  const [finalMatchData, setFinalMatchData] = useState<MatchData | null>(null)
  const stopRef = useRef<(() => void) | null>(null)
  const targetHomeDots = useRef<PlayerDot[]>([])
  const targetAwayDots = useRef<PlayerDot[]>([])
  const baseHomeDots = useRef<PlayerDot[]>([])
  const baseAwayDots = useRef<PlayerDot[]>([])
  const targetBall = useRef<BallPos>({ x: 50, y: 65 })

  const isUserHome = club?.id === (match?.home_club_id as number)
  const isUserTeam = isUserHome || club?.id === (match?.away_club_id as number)
  const homeColor = '#dc2626'
  const awayColor = '#1d4ed8'

  useEffect(() => {
    const supabase = createClient()
    supabase
      .from('matches')
      .select('*, home_club:clubs!home_club_id(*), away_club:clubs!away_club_id(*)')
      .eq('id', matchId)
      .single()
      .then(async ({ data }) => {
        if (!data) return
        setMatch(data)

        if (data.status === 'completed') {
          setStatus('finished')
          setHomeScore(data.home_score ?? 0)
          setAwayScore(data.away_score ?? 0)
          return
        }

        const [{ data: hp }, { data: ap }] = await Promise.all([
          supabase.from('players').select('id,name,position,jersey_number,overall').eq('club_id', data.home_club_id).order('overall', { ascending: false }).limit(18),
          supabase.from('players').select('id,name,position,jersey_number,overall').eq('club_id', data.away_club_id).order('overall', { ascending: false }).limit(18),
        ])

        const mapP = (arr: Record<string, unknown>[]): PlayerInfo[] =>
          (arr ?? []).map((p, i) => ({ id: p.id as number, name: p.name as string, position: p.position as string, number: (p.jersey_number as number) ?? i + 1, overall: p.overall as number }))

        const hList = mapP((hp ?? []) as Record<string, unknown>[])
        const aList = mapP((ap ?? []) as Record<string, unknown>[])
        setHomePlayers(hList)
        setAwayPlayers(aList)
        const hDots = buildPositions(hList, '4-4-2', true)
        const aDots = buildPositions(aList, '4-4-2', false)
        setHomeDots(hDots)
        setAwayDots(aDots)
        baseHomeDots.current = hDots
        baseAwayDots.current = aDots
        targetHomeDots.current = hDots.map(d => ({ ...d }))
        targetAwayDots.current = aDots.map(d => ({ ...d }))
        setStatus('playing')

        const homeRating = hList.slice(0, 11).reduce((s, p) => s + (p.overall ?? 70), 0) / 11 || 70
        const awayRating = aList.slice(0, 11).reduce((s, p) => s + (p.overall ?? 70), 0) / 11 || 70

        stopRef.current = simulateLiveMatch(
          { homeRating, awayRating, matchId, homeClubId: data.home_club_id as number, awayClubId: data.away_club_id as number },
          (ev, min, hs, as_) => {
            setMinute(min)
            setHomeScore(hs)
            setAwayScore(as_)
            setEvents(prev => [ev, ...prev].slice(0, 60))
            setLastEvent(ev)
            setTimeout(() => setLastEvent(null), 2800)
            const isHomeEv = ev.clubId === (data.home_club_id as number)
            // Update target ball position (animation loop lerps toward this)
            targetBall.current = { x: 15 + Math.random() * 70, y: isHomeEv ? 15 + Math.random() * 50 : 65 + Math.random() * 20 }
            // Move players toward attack/defend based on possession
            const homeShiftY = isHomeEv ? -12 : 8   // home attacks up, defends down
            const awayShiftY = isHomeEv ? 8 : -12
            const homeShiftX = (Math.random() - 0.5) * 6
            const awayShiftX = (Math.random() - 0.5) * 6
            targetHomeDots.current = baseHomeDots.current.map(d => ({
              ...d,
              x: clampCoord(d.x + homeShiftX + (Math.random() - 0.5) * 8),
              y: clampCoord(d.y + homeShiftY + (Math.random() - 0.5) * 6),
            }))
            targetAwayDots.current = baseAwayDots.current.map(d => ({
              ...d,
              x: clampCoord(d.x + awayShiftX + (Math.random() - 0.5) * 8),
              y: clampCoord(d.y + awayShiftY + (Math.random() - 0.5) * 6),
            }))
          },
          async (hs, as_, md) => {
            setStatus('finished')
            setHomeScore(hs)
            setAwayScore(as_)
            setFinalMatchData(md)
            await fetch('/api/game/match', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ matchId, managerClubId: club?.id, precomputed: { homeScore: hs, awayScore: as_, matchData: md } }),
            })
          }
        )
      })
    return () => { stopRef.current?.() }
  }, [matchId, club?.id])

  // Smooth lerp animation loop at 25fps
  useEffect(() => {
    if (status !== 'playing') return
    const interval = setInterval(() => {
      setHomeDots(prev => {
        const tgts = targetHomeDots.current
        if (!tgts.length) return prev
        return prev.map((d, i) => {
          const t = tgts[i]
          if (!t) return d
          return { ...d, x: d.x + (t.x - d.x) * 0.12, y: d.y + (t.y - d.y) * 0.12 }
        })
      })
      setAwayDots(prev => {
        const tgts = targetAwayDots.current
        if (!tgts.length) return prev
        return prev.map((d, i) => {
          const t = tgts[i]
          if (!t) return d
          return { ...d, x: d.x + (t.x - d.x) * 0.12, y: d.y + (t.y - d.y) * 0.12 }
        })
      })
      setBall(prev => ({
        x: prev.x + (targetBall.current.x - prev.x) * 0.18,
        y: prev.y + (targetBall.current.y - prev.y) * 0.18,
      }))
    }, 40)
    return () => clearInterval(interval)
  }, [status])

  const makeSubstitution = useCallback((outIdx: number, inPlayer: PlayerInfo) => {
    if (subsUsed >= 3) return
    if (isUserHome) {
      setHomePlayers(prev => prev.map((p, i) => i === outIdx ? inPlayer : p))
      setHomeDots(prev => prev.map((d, i) => i === outIdx ? { ...d, id: inPlayer.id, name: inPlayer.name, number: inPlayer.number } : d))
    } else {
      setAwayPlayers(prev => prev.map((p, i) => i === outIdx ? inPlayer : p))
      setAwayDots(prev => prev.map((d, i) => i === outIdx ? { ...d, id: inPlayer.id, name: inPlayer.name, number: inPlayer.number } : d))
    }
    setSubsUsed(s => s + 1)
    setShowSubs(false)
    setEvents(prev => [{ minute, type: 'substitution', playerName: inPlayer.name, clubId: club?.id ?? 0, description: `🔄 Entra: ${inPlayer.name}` }, ...prev])
  }, [isUserHome, minute, club?.id, subsUsed])

  if (status === 'loading') return (
    <div className="flex items-center justify-center min-h-screen" style={{ background: '#080c14' }}>
      <div className="text-slate-400 animate-pulse">Carregando partida...</div>
    </div>
  )

  const homeClub = match?.home_club as Record<string, unknown>
  const awayClub = match?.away_club as Record<string, unknown>
  const userPlayers = isUserHome ? homePlayers : awayPlayers
  const startingXI = userPlayers.slice(0, 11)
  const bench = userPlayers.slice(11)

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#080c14' }}>
      {/* scoreboard */}
      <div className="flex items-center justify-between px-6 py-4" style={{ background: 'linear-gradient(135deg,#0f1923,#1a2a3a)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="flex items-center gap-3 w-1/3">
          <span className="text-3xl">{(homeClub?.logo_emoji as string) ?? '⚽'}</span>
          <div>
            <div className="text-white font-bold">{homeClub?.name as string ?? 'Casa'}</div>
            <div className="text-slate-400 text-xs">{homeClub?.city as string}</div>
          </div>
        </div>
        <div className="text-center w-1/3">
          <div className="text-5xl font-bold text-white tabular-nums">{homeScore} – {awayScore}</div>
          <div className="text-sm mt-1 font-semibold" style={{ color: status === 'playing' ? '#10b981' : '#94a3b8' }}>
            {status === 'playing' ? `${minute}'` : 'Fim de Jogo'}
          </div>
          {status === 'playing' && (
            <div className="mt-1">
              <div className="inline-block w-2 h-2 rounded-full bg-green-400 animate-pulse mr-1"/>
              <span className="text-xs text-green-400">AO VIVO</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-3 justify-end w-1/3">
          <div className="text-right">
            <div className="text-white font-bold">{awayClub?.name as string ?? 'Fora'}</div>
            <div className="text-slate-400 text-xs">{awayClub?.city as string}</div>
          </div>
          <span className="text-3xl">{(awayClub?.logo_emoji as string) ?? '⚽'}</span>
        </div>
      </div>

      <div className="flex flex-1" style={{ minHeight: 0 }}>
        {/* pitch */}
        <div className="flex-1 p-4 flex items-start justify-center" style={{ overflowY: 'auto' }}>
          <div style={{ width: '100%', maxWidth: '480px' }}>
            <PitchSVG homeDots={homeDots} awayDots={awayDots} ball={ball} lastEvent={lastEvent} homeColor={homeColor} awayColor={awayColor}/>
            {/* legend */}
            <div className="flex justify-center gap-6 mt-2 text-xs text-slate-400">
              <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full inline-block" style={{ background: homeColor }}/>{homeClub?.short_name as string ?? homeClub?.name as string ?? 'Casa'}</div>
              <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full inline-block" style={{ background: awayColor }}/>{awayClub?.short_name as string ?? awayClub?.name as string ?? 'Fora'}</div>
            </div>
          </div>
        </div>

        {/* right panel */}
        <div className="w-80 flex flex-col" style={{ borderLeft: '1px solid rgba(255,255,255,0.06)', overflowY: 'auto' }}>
          {/* controls */}
          {isUserTeam && status === 'playing' && (
            <div className="p-3 flex gap-2" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <button onClick={() => { setShowSubs(!showSubs); setShowInstructions(false) }} className="flex-1 text-xs py-2 px-3 rounded-lg font-semibold" style={{ background: showSubs ? '#3b82f6' : 'rgba(59,130,246,0.15)', color: '#60a5fa', border: '1px solid rgba(59,130,246,0.3)' }}>
                🔄 Subs ({subsUsed}/3)
              </button>
              <button onClick={() => { setShowInstructions(!showInstructions); setShowSubs(false) }} className="flex-1 text-xs py-2 px-3 rounded-lg font-semibold" style={{ background: showInstructions ? '#8b5cf6' : 'rgba(139,92,246,0.15)', color: '#a78bfa', border: '1px solid rgba(139,92,246,0.3)' }}>
                🎯 Instruções
              </button>
            </div>
          )}

          {/* subs panel */}
          {showSubs && (
            <div className="p-3" style={{ background: 'rgba(0,0,0,0.3)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <div className="text-xs font-bold text-slate-300 mb-2">Substituir jogador (banco: {bench.length}):</div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {startingXI.slice(1).map((starter, i) => (
                  <div key={starter.id} className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-400 truncate flex-1">{starter.name.split(' ').pop()}</span>
                    <div className="flex gap-1">
                      {bench.slice(0, 3).map(sub => (
                        <button key={sub.id} onClick={() => makeSubstitution(i + 1, sub)} className="text-xs px-2 py-0.5 rounded" style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }}>
                          {sub.name.split(' ').pop()?.slice(0, 6)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* instructions */}
          {showInstructions && (
            <div className="p-3" style={{ background: 'rgba(0,0,0,0.3)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <div className="text-xs font-bold text-slate-300 mb-2">Instrução tática:</div>
              <div className="grid grid-cols-2 gap-1">
                {['Pressionar alto', 'Recuar a defesa', 'Mais posse', 'Jogo direto', 'Cruzamentos', 'Jogo pelas pontas', 'Marcar homem a homem', 'Explorar espaços'].map(instr => (
                  <button key={instr} onClick={() => { setTacticalInstruction(instr); setShowInstructions(false); setEvents(prev => [{ minute, type: 'var', playerName: '', clubId: club?.id ?? 0, description: `📢 ${instr}` }, ...prev]) }} className="text-xs px-2 py-1.5 rounded-lg" style={{ background: tacticalInstruction === instr ? 'rgba(139,92,246,0.3)' : 'rgba(255,255,255,0.05)', color: tacticalInstruction === instr ? '#a78bfa' : '#94a3b8', border: `1px solid ${tacticalInstruction === instr ? 'rgba(139,92,246,0.5)' : 'rgba(255,255,255,0.08)'}` }}>
                    {instr}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* events */}
          <div className="flex-1 overflow-y-auto p-3">
            <div className="text-xs font-bold text-slate-400 mb-2 uppercase tracking-wider">📋 Eventos da Partida</div>
            {events.length === 0 && <div className="text-slate-500 text-xs">Aguardando o apito inicial...</div>}
            {events.map((ev, i) => (
              <div key={i} className="flex items-start gap-2 py-1.5 px-2 rounded-lg mb-1 text-xs" style={{ background: ev.type === 'goal' || ev.type === 'penalty' ? 'rgba(255,215,0,0.1)' : ev.type === 'yellow_card' ? 'rgba(234,179,8,0.08)' : ev.type === 'red_card' ? 'rgba(239,68,68,0.08)' : 'rgba(255,255,255,0.03)', border: ev.type === 'goal' ? '1px solid rgba(255,215,0,0.25)' : '1px solid transparent' }}>
                <span className="text-slate-400 w-8 shrink-0 font-mono">{ev.minute}'</span>
                <span className="shrink-0">{ev.type === 'goal' ? '⚽' : ev.type === 'own_goal' ? '🔴' : ev.type === 'yellow_card' ? '🟨' : ev.type === 'red_card' ? '🟥' : ev.type === 'substitution' ? '🔄' : ev.type === 'save' ? '🧤' : ev.type === 'var' ? '📺' : ev.type === 'chance' ? '🎯' : '⚡'}</span>
                <span className="text-slate-300 leading-tight">{ev.description}</span>
              </div>
            ))}
          </div>

          {status === 'finished' && (
            <div className="p-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <div className="text-center text-white font-bold text-lg mb-2">{homeScore} – {awayScore}</div>
              {finalMatchData && (
                <div className="grid grid-cols-3 gap-2 text-xs text-center mb-3">
                  <div>
                    <div className="text-slate-400">Posse</div>
                    <div className="text-white font-semibold">{finalMatchData.stats.possession[0]}% – {finalMatchData.stats.possession[1]}%</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Chutes</div>
                    <div className="text-white font-semibold">{finalMatchData.stats.shots[0]} – {finalMatchData.stats.shots[1]}</div>
                  </div>
                  <div>
                    <div className="text-slate-400">No alvo</div>
                    <div className="text-white font-semibold">{finalMatchData.stats.shots_on_target[0]} – {finalMatchData.stats.shots_on_target[1]}</div>
                  </div>
                </div>
              )}
              <button onClick={() => router.push('/dashboard')} className="w-full py-2.5 rounded-xl text-sm font-bold" style={{ background: 'linear-gradient(135deg,#10b981,#059669)', color: 'white' }}>
                Ver Dashboard →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
