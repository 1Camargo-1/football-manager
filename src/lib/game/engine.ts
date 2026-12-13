import type { Player, Match, MatchData, MatchEvent, MatchStats, Tactics } from '@/types/game'
import { poissonRandom, seededRandom, weightedRandom, clamp } from '@/lib/utils'

interface TeamInfo {
  clubId: number
  clubName: string
  rating: number
  attackRating: number
  defenseRating: number
  midRating: number
  tactics?: Tactics
  players: Player[]
}

interface SimulationInput {
  match: Match
  homeTeam: TeamInfo
  awayTeam: TeamInfo
  isUserTeam: 'home' | 'away' | null
}

const COMMENTARY_POOL = {
  goal: [
    '{player} abre o placar! É gol!',
    'QUE GOLAÇO de {player}! A torcida vai à loucura!',
    '{player} não perdoa e marca o {n}º gol do jogo!',
    'É GOOOL! {player} coloca {club} na frente!',
    '{player} domina e finaliza com precisão. Mais um gol no jogo!',
    'Que arrancada de {player}! Goleiro não teve chance!',
    '{player} estava livre na área e não desperdiçou!',
  ],
  chance: [
    '{player} tenta mas manda para fora.',
    'Grande jogada de {player}, mas o goleiro defendeu bem!',
    'A bola passou perto! {player} quase marcou.',
    '{player} arrisca de fora da área, mas vai por cima.',
    'Cabeçada de {player}, mas direto para as mãos do goleiro.',
  ],
  yellow: [
    '{player} recebe o cartão amarelo após falta dura.',
    '{player} vai ao livro do árbitro por reclamação excessiva.',
    '{player} derruba o adversário e é punido com amarelo.',
  ],
  red: [
    '{player} vê o cartão vermelho após entrada violenta!',
    '{player} é expulso! Jogo chega a 10!',
  ],
  save: [
    'Grande defesa do goleiro! Salvou o {club}!',
    'O goleiro voou no canto e defendeu brilhantemente!',
    'Impressionante reflexo do arqueiro para salvar a bola!',
  ],
  penalty: [
    'PÊNALTI para {club}! A torcida na expectativa...',
    'Mão na bola na área! Árbitro não hesita e aponta a marca.',
  ],
  var: [
    'VAR está revisando o lance... A decisão vai mudar!',
    'O árbitro vai ao monitor do VAR para verificar o ocorrido.',
  ],
}

function pickComment(type: keyof typeof COMMENTARY_POOL, vars: Record<string, string> = ''): string {
  const pool = COMMENTARY_POOL[type]
  const template = pool[Math.floor(Math.random() * pool.length)]
  return template.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? k)
}

function calcTeamRating(players: Player[], tactics?: Tactics): { attack: number; defense: number; mid: number; overall: number } {
  if (!players.length) return { attack: 70, defense: 70, mid: 70, overall: 70 }

  const gk = players.find(p => p.position === 'GK')
  const defs = players.filter(p => ['CB','LB','RB','LWB','RWB'].includes(p.position))
  const mids = players.filter(p => ['CDM','CM','CAM','LM','RM'].includes(p.position))
  const atts = players.filter(p => ['LW','RW','CF','ST'].includes(p.position))

  const avg = (arr: Player[], stat: keyof Player) =>
    arr.length ? arr.reduce((s, p) => s + (p[stat] as number), 0) / arr.length : 70

  const attackRating = (avg(atts, 'shooting') * 0.4 + avg(atts, 'pace') * 0.25 + avg(mids, 'passing') * 0.2 + avg(atts, 'dribbling') * 0.15)
  const defenseRating = (avg(defs, 'defending') * 0.4 + avg(defs, 'physical') * 0.25 + ((gk?.gk_reflexes ?? 70) * 0.2) + ((gk?.overall ?? 70) * 0.15))
  const midRating = (avg(mids, 'passing') * 0.35 + avg(mids, 'dribbling') * 0.3 + avg(mids, 'physical') * 0.2 + avg(mids, 'defending') * 0.15)

  // Tactical modifiers
  let attackMod = 1.0
  let defenseMod = 1.0
  if (tactics) {
    const mentalityMods: Record<string, [number, number]> = {
      very_defensive: [0.75, 1.2],
      defensive: [0.85, 1.1],
      cautious: [0.9, 1.05],
      balanced: [1.0, 1.0],
      positive: [1.05, 0.95],
      attacking: [1.15, 0.88],
      very_attacking: [1.25, 0.78],
    }
    const [atk, def] = mentalityMods[tactics.mentality] ?? [1, 1]
    attackMod = atk
    defenseMod = def
  }

  return {
    attack: clamp(attackRating * attackMod, 40, 99),
    defense: clamp(defenseRating * defenseMod, 40, 99),
    mid: clamp(midRating, 40, 99),
    overall: clamp((attackRating + defenseRating + midRating) / 3, 40, 99),
  }
}

function generateEvents(
  homeTeam: TeamInfo,
  awayTeam: TeamInfo,
  homeGoals: number,
  awayGoals: number,
  rng: () => number
): { events: MatchEvent[]; commentary: string[] } {
  const events: MatchEvent[] = []
  const commentary: string[] = []

  const allPlayers = {
    home: homeTeam.players,
    away: awayTeam.players,
  }

  const pickPlayer = (side: 'home' | 'away', forGoal = false): Player | undefined => {
    const players = allPlayers[side].filter(p => !p.injured)
    if (!players.length) return undefined
    if (forGoal) {
      const attackers = players.filter(p => ['LW','RW','CF','ST','CAM'].includes(p.position))
      if (attackers.length && rng() < 0.75) {
        return attackers[Math.floor(rng() * attackers.length)]
      }
    }
    return players[Math.floor(rng() * players.length)]
  }

  // Assign goal minutes
  const homeGoalMins: number[] = []
  const awayGoalMins: number[] = []

  for (let i = 0; i < homeGoals; i++) {
    homeGoalMins.push(Math.floor(rng() * 90) + 1)
  }
  for (let i = 0; i < awayGoals; i++) {
    awayGoalMins.push(Math.floor(rng() * 90) + 1)
  }

  // Sort all goal times
  const allGoalEvents = [
    ...homeGoalMins.map(m => ({ minute: m, side: 'home' as const })),
    ...awayGoalMins.map(m => ({ minute: m, side: 'away' as const })),
  ].sort((a, b) => a.minute - b.minute)

  let goalCount = 0
  for (const { minute, side } of allGoalEvents) {
    goalCount++
    const scorer = pickPlayer(side, true)
    const isOwnGoal = rng() < 0.03
    const isPenalty = rng() < 0.15

    const teamId = side === 'home' ? homeTeam.clubId : awayTeam.clubId
    const teamName = side === 'home' ? homeTeam.clubName : awayTeam.clubName

    events.push({
      minute,
      type: isOwnGoal ? 'own_goal' : isPenalty ? 'penalty' : 'goal',
      playerId: scorer?.id,
      playerName: scorer?.name,
      clubId: teamId,
      description: scorer?.name ?? 'Jogador',
      extraTime: minute > 90,
    })

    commentary.push(`${minute}' - ` + pickComment(
      isPenalty ? 'penalty' : 'goal',
      { player: scorer?.name ?? 'Jogador', club: teamName, n: String(goalCount) }
    ))
  }

  // Add yellow cards (3-5 total)
  const numYellows = 3 + Math.floor(rng() * 3)
  for (let i = 0; i < numYellows; i++) {
    const side = rng() < 0.5 ? 'home' : 'away'
    const player = pickPlayer(side)
    if (!player) continue
    const teamId = side === 'home' ? homeTeam.clubId : awayTeam.clubId
    const minute = Math.floor(rng() * 90) + 1

    events.push({
      minute,
      type: 'yellow_card',
      playerId: player.id,
      playerName: player.name,
      clubId: teamId,
      description: `Cartão amarelo: ${player.name}`,
    })
    commentary.push(`${minute}' - ` + pickComment('yellow', { player: player.name }))
  }

  // Add chances (missed shots)
  const numChances = 4 + Math.floor(rng() * 6)
  for (let i = 0; i < numChances; i++) {
    const side = rng() < 0.5 ? 'home' : 'away'
    const player = pickPlayer(side, true)
    if (!player) continue
    const teamId = side === 'home' ? homeTeam.clubId : awayTeam.clubId
    const minute = Math.floor(rng() * 90) + 1

    events.push({
      minute,
      type: 'chance',
      playerId: player.id,
      playerName: player.name,
      clubId: teamId,
      description: `Oportunidade: ${player.name}`,
    })
    if (rng() < 0.5) {
      commentary.push(`${minute}' - ` + pickComment('chance', { player: player.name }))
    }
  }

  // Sort all events by minute
  events.sort((a, b) => a.minute - b.minute)

  // Halftime and full time commentary
  commentary.unshift('Bola rolando! Começa a partida!')
  commentary.push('Fim da partida!')

  return { events, commentary: commentary.sort(() => Math.random() - 0.5).slice(0, 20) }
}

function generateStats(
  homeTeam: TeamInfo,
  awayTeam: TeamInfo,
  homeGoals: number,
  awayGoals: number,
  rng: () => number
): MatchStats {
  const homePoss = clamp(
    45 + (homeTeam.midRating - awayTeam.midRating) * 0.3 + (rng() * 20 - 10),
    25, 75
  )
  const awayPoss = 100 - homePoss

  const homeShots = clamp(
    homeGoals * 4 + Math.floor(rng() * 8) + 2 + Math.floor((homeTeam.attackRating - awayTeam.defenseRating) / 10),
    homeGoals, 25
  )
  const awayShots = clamp(
    awayGoals * 4 + Math.floor(rng() * 8) + 2 + Math.floor((awayTeam.attackRating - homeTeam.defenseRating) / 10),
    awayGoals, 25
  )

  const homeSot = clamp(homeGoals + Math.floor(rng() * 4) + 1, homeGoals, homeShots)
  const awaySot = clamp(awayGoals + Math.floor(rng() * 4) + 1, awayGoals, awayShots)

  return {
    possession: [Math.round(homePoss), Math.round(awayPoss)],
    shots: [homeShots, awayShots],
    shots_on_target: [homeSot, awaySot],
    corners: [Math.floor(rng() * 8) + 1, Math.floor(rng() * 8) + 1],
    fouls: [Math.floor(rng() * 12) + 4, Math.floor(rng() * 12) + 4],
    yellow_cards: [
      Math.floor(rng() * 4), Math.floor(rng() * 4)
    ],
    red_cards: [rng() < 0.05 ? 1 : 0, rng() < 0.05 ? 1 : 0],
    offsides: [Math.floor(rng() * 5), Math.floor(rng() * 5)],
    saves: [awaySot - awayGoals, homeSot - homeGoals],
    xg: [
      parseFloat((homeGoals * 0.8 + rng() * 0.8).toFixed(2)),
      parseFloat((awayGoals * 0.8 + rng() * 0.8).toFixed(2)),
    ],
  }
}

export function simulateMatch(input: SimulationInput): {
  homeScore: number
  awayScore: number
  matchData: MatchData
} {
  const seed = input.match.id * 7 + new Date(input.match.match_date).getTime() % 10000
  const rng = seededRandom(seed)

  const homeRatings = calcTeamRating(input.homeTeam.players, input.homeTeam.tactics)
  const awayRatings = calcTeamRating(input.awayTeam.players, input.awayTeam.tactics)

  // Home advantage
  const homeAdvantage = 0.15

  // Expected goals via adjusted Poisson
  const homeXG = clamp(
    1.3 * (homeRatings.attack / awayRatings.defense) * (1 + homeAdvantage),
    0.3, 4.5
  )
  const awayXG = clamp(
    1.3 * (awayRatings.attack / homeRatings.defense),
    0.3, 4.5
  )

  const homeScore = poissonRandom(homeXG, rng)
  const awayScore = poissonRandom(awayXG, rng)

  const { events, commentary } = generateEvents(
    { ...input.homeTeam, ...homeRatings },
    { ...input.awayTeam, ...awayRatings },
    homeScore, awayScore, rng
  )

  const stats = generateStats(
    { ...input.homeTeam, ...homeRatings },
    { ...input.awayTeam, ...awayRatings },
    homeScore, awayScore, rng
  )

  const homeLineup = input.homeTeam.players.slice(0, 11).map(p => p.id)
  const awayLineup = input.awayTeam.players.slice(0, 11).map(p => p.id)

  return {
    homeScore,
    awayScore,
    matchData: {
      events,
      stats,
      home_lineup: homeLineup,
      away_lineup: awayLineup,
      home_subs: input.homeTeam.players.slice(11, 16).map(p => p.id),
      away_subs: input.awayTeam.players.slice(11, 16).map(p => p.id),
      commentary,
    },
  }
}

export function simulateLiveMatch(
  input: SimulationInput,
  onMinute: (minute: number, events: MatchEvent[], homeScore: number, awayScore: number) => void
): Promise<{ homeScore: number; awayScore: number; matchData: MatchData }> {
  return new Promise((resolve) => {
    const result = simulateMatch(input)
    let currentMinute = 0

    const events = [...result.matchData.events].sort((a, b) => a.minute - b.minute)
    let homeScore = 0
    let awayScore = 0

    const interval = setInterval(() => {
      currentMinute += 1
      if (currentMinute > 95) {
        clearInterval(interval)
        resolve(result)
        return
      }

      const minuteEvents = events.filter(e => e.minute === currentMinute)
      for (const ev of minuteEvents) {
        if (ev.type === 'goal' || ev.type === 'penalty') {
          if (ev.clubId === input.homeTeam.clubId) homeScore++
          else awayScore++
        }
      }

      onMinute(currentMinute, minuteEvents, homeScore, awayScore)
    }, 500) // 500ms per minute for live simulation
  })
}
