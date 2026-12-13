import type { Player, Club, Position } from '@/types/game'
import { CLUBS_DATA, COUNTRIES_DATA, NAME_POOLS, DEFAULT_NAMES } from '@/data/gameData'
import { seededRandom, clamp } from '@/lib/utils'

const POSITIONS: Position[] = [
  'GK', 'CB', 'CB', 'LB', 'RB',
  'CDM', 'CM', 'CM', 'CAM',
  'LW', 'RW', 'ST',
]

const POSITION_ATTRIBUTES: Record<string, { primary: string[]; secondary: string[] }> = {
  GK: { primary: ['gk_reflexes', 'gk_diving', 'gk_positioning'], secondary: ['gk_handling', 'gk_kicking'] },
  CB: { primary: ['defending', 'physical', 'pace'], secondary: ['passing', 'shooting', 'dribbling'] },
  LB: { primary: ['defending', 'pace', 'passing'], secondary: ['physical', 'shooting', 'dribbling'] },
  RB: { primary: ['defending', 'pace', 'passing'], secondary: ['physical', 'shooting', 'dribbling'] },
  LWB: { primary: ['pace', 'defending', 'passing'], secondary: ['physical', 'dribbling', 'shooting'] },
  RWB: { primary: ['pace', 'defending', 'passing'], secondary: ['physical', 'dribbling', 'shooting'] },
  CDM: { primary: ['defending', 'physical', 'passing'], secondary: ['pace', 'shooting', 'dribbling'] },
  CM: { primary: ['passing', 'dribbling', 'physical'], secondary: ['defending', 'shooting', 'pace'] },
  CAM: { primary: ['passing', 'dribbling', 'shooting'], secondary: ['pace', 'physical', 'defending'] },
  LM: { primary: ['pace', 'dribbling', 'passing'], secondary: ['shooting', 'physical', 'defending'] },
  RM: { primary: ['pace', 'dribbling', 'passing'], secondary: ['shooting', 'physical', 'defending'] },
  LW: { primary: ['pace', 'dribbling', 'shooting'], secondary: ['passing', 'physical', 'defending'] },
  RW: { primary: ['pace', 'dribbling', 'shooting'], secondary: ['passing', 'physical', 'defending'] },
  ST: { primary: ['shooting', 'physical', 'pace'], secondary: ['dribbling', 'passing', 'defending'] },
  CF: { primary: ['shooting', 'dribbling', 'pace'], secondary: ['passing', 'physical', 'defending'] },
}

function getName(nationalityId: number, rng: () => number): string {
  const pool = NAME_POOLS[nationalityId] ?? DEFAULT_NAMES
  const first = pool.first[Math.floor(rng() * pool.first.length)]
  const last = pool.last[Math.floor(rng() * pool.last.length)]
  return `${first} ${last}`
}

function generatePlayerValue(overall: number): number {
  if (overall >= 90) return Math.floor((overall - 85) * 15_000_000) + 50_000_000
  if (overall >= 80) return Math.floor((overall - 75) * 3_000_000) + 10_000_000
  if (overall >= 70) return Math.floor((overall - 65) * 500_000) + 1_000_000
  if (overall >= 60) return Math.floor((overall - 55) * 150_000) + 200_000
  return Math.floor((overall - 50) * 50_000) + 100_000
}

function generateWage(overall: number, reputation: number): number {
  const base = overall >= 85 ? 100_000 : overall >= 75 ? 40_000 : overall >= 65 ? 15_000 : 5_000
  const repMod = 1 + (reputation - 60) * 0.02
  return Math.floor(base * repMod)
}

function generatePlayerAttributes(
  position: Position,
  overall: number,
  rng: () => number
): Partial<Player> {
  const spread = 15
  const variation = () => Math.floor((rng() * spread * 2) - spread)

  const attrs = POSITION_ATTRIBUTES[position] ?? POSITION_ATTRIBUTES['CM']

  const stats: Record<string, number> = {
    pace: clamp(overall - 5 + variation(), 30, 99),
    shooting: clamp(overall - 5 + variation(), 30, 99),
    passing: clamp(overall - 5 + variation(), 30, 99),
    dribbling: clamp(overall - 5 + variation(), 30, 99),
    defending: clamp(overall - 5 + variation(), 30, 99),
    physical: clamp(overall - 5 + variation(), 30, 99),
  }

  // Boost primary attributes
  for (const attr of attrs.primary) {
    if (stats[attr] !== undefined) {
      stats[attr] = clamp(stats[attr]! + 10, 30, 99)
    }
  }

  // Reduce secondary attributes for non-primary positions
  const nonPrimary = Object.keys(stats).filter(a => !attrs.primary.includes(a) && !attrs.secondary.includes(a))
  for (const attr of nonPrimary) {
    stats[attr] = clamp(stats[attr]! - 8, 30, 99)
  }

  if (position === 'GK') {
    stats.shooting = clamp(30 + Math.floor(rng() * 20), 25, 55)
    stats.defending = clamp(overall - 15 + variation(), 30, 65)
    stats.gk_diving = clamp(overall - 2 + variation(), 40, 99)
    stats.gk_handling = clamp(overall - 3 + variation(), 40, 99)
    stats.gk_kicking = clamp(overall - 5 + variation(), 35, 90)
    stats.gk_reflexes = clamp(overall - 2 + variation(), 40, 99)
    stats.gk_speed = clamp(overall - 10 + variation(), 35, 85)
    stats.gk_positioning = clamp(overall - 3 + variation(), 40, 99)
  }

  return stats
}

export function generatePlayersForClub(
  club: (typeof CLUBS_DATA)[0],
  startId: number,
  rng: () => number
): Omit<Player, 'nationality' | 'club'>[] {
  const [id, name, , countryId, , reputation] = club
  const players: Omit<Player, 'nationality' | 'club'>[] = []

  // Squad size: 23 players
  const squadPositions: Position[] = [
    'GK', 'GK',
    'CB', 'CB', 'CB',
    'LB', 'RB', 'LWB', 'RWB',
    'CDM', 'CM', 'CM', 'CAM',
    'LM', 'RM',
    'LW', 'RW',
    'ST', 'ST', 'CF',
    'CB', 'CM', 'ST',
  ]

  const baseOverall = clamp(
    42 + (reputation as number) * 0.6 + (rng() * 10 - 5),
    55, 93
  )

  // Nationalities: 60% home country, 40% random
  const foreignNationalities = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 15, 19, 20]

  squadPositions.forEach((position, index) => {
    const isStarter = index < 11
    const spread = isStarter ? 5 : 10
    const overall = clamp(baseOverall - (isStarter ? 0 : 8) + (rng() * spread * 2 - spread), 50, 99)

    const isForign = rng() < 0.4
    const nationalityId = isForign
      ? foreignNationalities[Math.floor(rng() * foreignNationalities.length)]
      : (countryId as number)

    const potentialDiff = Math.floor(rng() * 15)
    const potential = clamp(overall + potentialDiff, overall, 99)

    const age = isStarter
      ? Math.floor(21 + rng() * 14)
      : rng() < 0.5 ? Math.floor(17 + rng() * 5) : Math.floor(28 + rng() * 10)

    const playerRng = seededRandom(startId * 100 + index + (id as number))
    const attrs = generatePlayerAttributes(position, overall, playerRng)

    const contractYears = Math.floor(rng() * 4) + 1
    const contractExpires = new Date()
    contractExpires.setFullYear(contractExpires.getFullYear() + contractYears)

    const value = generatePlayerValue(overall)
    const wage = generateWage(overall, reputation as number)

    players.push({
      id: startId + index,
      name: getName(nationalityId, rng),
      nationality_id: nationalityId,
      club_id: id as number,
      position,
      age,
      overall: Math.round(overall),
      potential: Math.round(potential),
      pace: (attrs.pace ?? Math.round(overall)) as number,
      shooting: (attrs.shooting ?? Math.round(overall)) as number,
      passing: (attrs.passing ?? Math.round(overall)) as number,
      dribbling: (attrs.dribbling ?? Math.round(overall)) as number,
      defending: (attrs.defending ?? Math.round(overall)) as number,
      physical: (attrs.physical ?? Math.round(overall)) as number,
      gk_diving: attrs.gk_diving as number | undefined,
      gk_handling: attrs.gk_handling as number | undefined,
      gk_kicking: attrs.gk_kicking as number | undefined,
      gk_reflexes: attrs.gk_reflexes as number | undefined,
      gk_speed: attrs.gk_speed as number | undefined,
      gk_positioning: attrs.gk_positioning as number | undefined,
      value,
      weekly_wage: wage,
      contract_expires: contractExpires.toISOString().split('T')[0],
      jersey_number: index + 1,
      form: clamp(5 + Math.floor(rng() * 5), 1, 10),
      fitness: clamp(70 + Math.floor(rng() * 30), 60, 100),
      injured: rng() < 0.05,
      injury_duration_days: 0,
    })
  })

  return players
}

export function generateAllPlayers(): Omit<Player, 'nationality' | 'club'>[] {
  const rng = seededRandom(42) // Fixed seed for reproducibility
  const allPlayers: Omit<Player, 'nationality' | 'club'>[] = []
  let idCounter = 1

  for (const club of CLUBS_DATA) {
    const clubRng = seededRandom(idCounter * 13 + (club[0] as number))
    const players = generatePlayersForClub(club, idCounter, clubRng)
    allPlayers.push(...players)
    idCounter += players.length
  }

  return allPlayers
}

export function generateFreeAgents(startId: number): Omit<Player, 'nationality' | 'club'>[] {
  const rng = seededRandom(999)
  const freeAgents: Omit<Player, 'nationality' | 'club'>[] = []

  const positions: Position[] = ['GK', 'CB', 'LB', 'RB', 'CM', 'CDM', 'CAM', 'LW', 'RW', 'ST']

  for (let i = 0; i < 50; i++) {
    const position = positions[Math.floor(rng() * positions.length)]
    const overall = clamp(55 + Math.floor(rng() * 25), 55, 80)
    const nationalityId = Math.floor(rng() * 20) + 1
    const age = Math.floor(28 + rng() * 10)

    const attrs = generatePlayerAttributes(position, overall, rng)
    const contractExpires = new Date()
    contractExpires.setMonth(contractExpires.getMonth() + 3)

    freeAgents.push({
      id: startId + i,
      name: getName(nationalityId, rng),
      nationality_id: nationalityId,
      club_id: null,
      position,
      age,
      overall,
      potential: overall,
      pace: (attrs.pace ?? overall) as number,
      shooting: (attrs.shooting ?? overall) as number,
      passing: (attrs.passing ?? overall) as number,
      dribbling: (attrs.dribbling ?? overall) as number,
      defending: (attrs.defending ?? overall) as number,
      physical: (attrs.physical ?? overall) as number,
      value: generatePlayerValue(overall),
      weekly_wage: generateWage(overall, 70),
      contract_expires: contractExpires.toISOString().split('T')[0],
      jersey_number: 99,
      form: clamp(3 + Math.floor(rng() * 4), 1, 10),
      fitness: clamp(60 + Math.floor(rng() * 40), 50, 100),
      injured: false,
      injury_duration_days: 0,
    })
  }

  return freeAgents
}
