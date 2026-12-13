export interface Country {
  id: number
  name: string
  code: string
  flag_emoji: string
}

export interface Competition {
  id: number
  name: string
  short_name: string
  type: 'league' | 'cup' | 'continental' | 'world'
  country_id: number | null
  tier: number
  teams_count: number
  logo_emoji: string
  primary_color: string
  country?: Country
}

export interface Club {
  id: number
  name: string
  short_name: string
  country_id: number
  competition_id: number
  reputation: number
  budget: number
  wage_budget: number
  wage_budget_used: number
  stadium_name: string
  stadium_capacity: number
  founded_year: number
  primary_color: string
  secondary_color: string
  logo_emoji: string
  country?: Country
  competition?: Competition
}

export type Position =
  | 'GK' | 'CB' | 'LB' | 'RB' | 'LWB' | 'RWB'
  | 'CDM' | 'CM' | 'CAM' | 'LM' | 'RM'
  | 'LW' | 'RW' | 'CF' | 'ST'

export interface Player {
  id: number
  name: string
  nationality_id: number
  club_id: number | null
  position: Position
  age: number
  overall: number
  potential: number
  pace: number
  shooting: number
  passing: number
  dribbling: number
  defending: number
  physical: number
  gk_diving?: number
  gk_handling?: number
  gk_kicking?: number
  gk_reflexes?: number
  gk_speed?: number
  gk_positioning?: number
  value: number
  weekly_wage: number
  contract_expires: string
  jersey_number: number
  form: number
  fitness: number
  injured: boolean
  injury_duration_days: number
  nationality?: Country
  club?: Club
}

export interface Manager {
  id: string
  user_id: string
  name: string
  nationality_id: number
  age: number
  reputation: number
  current_club_id: number
  career_start_date: string
  preferred_formation: string
  nationality?: Country
  current_club?: Club
}

export interface Season {
  id: number
  name: string
  start_date: string
  end_date: string
  current_game_date: string
  is_active: boolean
}

export interface CompetitionSeason {
  id: number
  competition_id: number
  season_id: number
  status: 'upcoming' | 'active' | 'completed'
  competition?: Competition
  season?: Season
}

export interface Standing {
  id: number
  competition_season_id: number
  club_id: number
  played: number
  won: number
  drawn: number
  lost: number
  goals_for: number
  goals_against: number
  points: number
  club?: Club
}

export interface MatchEvent {
  minute: number
  type: 'goal' | 'own_goal' | 'penalty' | 'yellow_card' | 'red_card' | 'substitution' | 'injury' | 'save' | 'chance' | 'var'
  playerId?: number
  playerName?: string
  player2Id?: number
  player2Name?: string
  clubId: number
  description: string
  extraTime?: boolean
}

export interface MatchStats {
  possession: [number, number]
  shots: [number, number]
  shots_on_target: [number, number]
  corners: [number, number]
  fouls: [number, number]
  yellow_cards: [number, number]
  red_cards: [number, number]
  offsides: [number, number]
  saves: [number, number]
  xg: [number, number]
}

export interface MatchData {
  events: MatchEvent[]
  stats: MatchStats
  home_lineup: number[]
  away_lineup: number[]
  home_subs: number[]
  away_subs: number[]
  commentary: string[]
}

export interface Match {
  id: number
  competition_season_id: number
  home_club_id: number
  away_club_id: number
  match_date: string
  round_number: number
  round_name: string
  status: 'scheduled' | 'live' | 'completed' | 'postponed'
  home_score: number
  away_score: number
  attendance: number
  home_formation: string
  away_formation: string
  match_data?: MatchData
  home_club?: Club
  away_club?: Club
  competition_season?: CompetitionSeason
}

export type Mentality = 'very_defensive' | 'defensive' | 'cautious' | 'balanced' | 'positive' | 'attacking' | 'very_attacking'
export type PressIntensity = 'off' | 'low' | 'medium' | 'high' | 'very_high'
export type DefensiveLine = 'very_low' | 'low' | 'normal' | 'high' | 'very_high'
export type Width = 'very_narrow' | 'narrow' | 'normal' | 'wide' | 'very_wide'
export type Tempo = 'very_slow' | 'slow' | 'normal' | 'fast' | 'very_fast'

export interface PlayerTacticalRole {
  player_id: number | null
  position_slot: string
  role: string
  duty: 'defend' | 'support' | 'attack'
  instructions?: string[]
}

export interface Tactics {
  id: number
  manager_id: string
  name: string
  formation: string
  mentality: Mentality
  press_intensity: PressIntensity
  defensive_line: DefensiveLine
  width: Width
  tempo: Tempo
  play_through: 'left' | 'center' | 'right' | 'mixed'
  cross_preference: 'early' | 'mixed' | 'late'
  fullback_behavior?: 'overlap' | 'stay' | 'rotate'
  set_piece_routine?: object
  player_positions: PlayerTacticalRole[]
  is_active: boolean
}

export interface Transfer {
  id: number
  player_id: number
  from_club_id: number
  to_club_id: number
  type: 'permanent' | 'loan' | 'free'
  fee: number
  weekly_wage: number
  contract_years: number
  status: 'proposed' | 'club_negotiating' | 'player_negotiating' | 'accepted' | 'rejected' | 'completed' | 'cancelled'
  initiated_date: string
  completed_date?: string
  notes?: string
  player?: Player
  from_club?: Club
  to_club?: Club
}

export interface Sponsorship {
  id: number
  club_id: number
  sponsor_name: string
  sponsor_logo_emoji: string
  type: 'kit_main' | 'kit_sleeve' | 'stadium' | 'training' | 'official_partner'
  annual_value: number
  start_date: string
  end_date: string
  status: 'proposed' | 'active' | 'expired' | 'terminated'
}

export interface News {
  id: number
  headline: string
  content: string
  type: 'match' | 'transfer' | 'general' | 'manager' | 'injury' | 'financial'
  importance: number
  club_id?: number
  match_id?: number
  transfer_id?: number
  published_at: string
  club?: Club
}

export interface ManagerJobOffer {
  id: number
  manager_id: string
  club_id: number
  offered_salary: number
  offered_budget: number
  message: string
  status: 'pending' | 'accepted' | 'rejected'
  expires_at: string
  created_at: string
  club?: Club
}

// Formation layout
export interface FormationSlot {
  slot: string
  position: Position
  x: number  // 0-100 on SVG
  y: number  // 0-100 on SVG
  label?: string
}

export const FORMATIONS: Record<string, FormationSlot[]> = {
  '4-4-2': [
    { slot: 'GK', position: 'GK', x: 50, y: 92 },
    { slot: 'LB', position: 'LB', x: 12, y: 72 },
    { slot: 'CB_L', position: 'CB', x: 34, y: 76 },
    { slot: 'CB_R', position: 'CB', x: 66, y: 76 },
    { slot: 'RB', position: 'RB', x: 88, y: 72 },
    { slot: 'LM', position: 'LM', x: 12, y: 50 },
    { slot: 'CM_L', position: 'CM', x: 34, y: 50 },
    { slot: 'CM_R', position: 'CM', x: 66, y: 50 },
    { slot: 'RM', position: 'RM', x: 88, y: 50 },
    { slot: 'ST_L', position: 'ST', x: 34, y: 22 },
    { slot: 'ST_R', position: 'ST', x: 66, y: 22 },
  ],
  '4-3-3': [
    { slot: 'GK', position: 'GK', x: 50, y: 92 },
    { slot: 'LB', position: 'LB', x: 12, y: 72 },
    { slot: 'CB_L', position: 'CB', x: 34, y: 76 },
    { slot: 'CB_R', position: 'CB', x: 66, y: 76 },
    { slot: 'RB', position: 'RB', x: 88, y: 72 },
    { slot: 'CM_L', position: 'CM', x: 20, y: 52 },
    { slot: 'CM', position: 'CM', x: 50, y: 54 },
    { slot: 'CM_R', position: 'CM', x: 80, y: 52 },
    { slot: 'LW', position: 'LW', x: 12, y: 22 },
    { slot: 'ST', position: 'ST', x: 50, y: 16 },
    { slot: 'RW', position: 'RW', x: 88, y: 22 },
  ],
  '4-2-3-1': [
    { slot: 'GK', position: 'GK', x: 50, y: 92 },
    { slot: 'LB', position: 'LB', x: 12, y: 72 },
    { slot: 'CB_L', position: 'CB', x: 34, y: 76 },
    { slot: 'CB_R', position: 'CB', x: 66, y: 76 },
    { slot: 'RB', position: 'RB', x: 88, y: 72 },
    { slot: 'CDM_L', position: 'CDM', x: 34, y: 60 },
    { slot: 'CDM_R', position: 'CDM', x: 66, y: 60 },
    { slot: 'LM', position: 'LM', x: 12, y: 40 },
    { slot: 'CAM', position: 'CAM', x: 50, y: 38 },
    { slot: 'RM', position: 'RM', x: 88, y: 40 },
    { slot: 'ST', position: 'ST', x: 50, y: 16 },
  ],
  '3-5-2': [
    { slot: 'GK', position: 'GK', x: 50, y: 92 },
    { slot: 'CB_L', position: 'CB', x: 24, y: 78 },
    { slot: 'CB', position: 'CB', x: 50, y: 80 },
    { slot: 'CB_R', position: 'CB', x: 76, y: 78 },
    { slot: 'LWB', position: 'LWB', x: 8, y: 54 },
    { slot: 'CM_L', position: 'CM', x: 28, y: 50 },
    { slot: 'CDM', position: 'CDM', x: 50, y: 54 },
    { slot: 'CM_R', position: 'CM', x: 72, y: 50 },
    { slot: 'RWB', position: 'RWB', x: 92, y: 54 },
    { slot: 'ST_L', position: 'ST', x: 34, y: 20 },
    { slot: 'ST_R', position: 'ST', x: 66, y: 20 },
  ],
  '3-4-3': [
    { slot: 'GK', position: 'GK', x: 50, y: 92 },
    { slot: 'CB_L', position: 'CB', x: 24, y: 78 },
    { slot: 'CB', position: 'CB', x: 50, y: 80 },
    { slot: 'CB_R', position: 'CB', x: 76, y: 78 },
    { slot: 'LM', position: 'LM', x: 10, y: 54 },
    { slot: 'CM_L', position: 'CM', x: 34, y: 56 },
    { slot: 'CM_R', position: 'CM', x: 66, y: 56 },
    { slot: 'RM', position: 'RM', x: 90, y: 54 },
    { slot: 'LW', position: 'LW', x: 14, y: 22 },
    { slot: 'ST', position: 'ST', x: 50, y: 16 },
    { slot: 'RW', position: 'RW', x: 86, y: 22 },
  ],
  '5-3-2': [
    { slot: 'GK', position: 'GK', x: 50, y: 92 },
    { slot: 'LWB', position: 'LWB', x: 8, y: 68 },
    { slot: 'CB_L', position: 'CB', x: 25, y: 78 },
    { slot: 'CB', position: 'CB', x: 50, y: 80 },
    { slot: 'CB_R', position: 'CB', x: 75, y: 78 },
    { slot: 'RWB', position: 'RWB', x: 92, y: 68 },
    { slot: 'CM_L', position: 'CM', x: 25, y: 48 },
    { slot: 'CDM', position: 'CDM', x: 50, y: 52 },
    { slot: 'CM_R', position: 'CM', x: 75, y: 48 },
    { slot: 'ST_L', position: 'ST', x: 34, y: 20 },
    { slot: 'ST_R', position: 'ST', x: 66, y: 20 },
  ],
  '4-1-4-1': [
    { slot: 'GK', position: 'GK', x: 50, y: 92 },
    { slot: 'LB', position: 'LB', x: 12, y: 72 },
    { slot: 'CB_L', position: 'CB', x: 34, y: 76 },
    { slot: 'CB_R', position: 'CB', x: 66, y: 76 },
    { slot: 'RB', position: 'RB', x: 88, y: 72 },
    { slot: 'CDM', position: 'CDM', x: 50, y: 62 },
    { slot: 'LM', position: 'LM', x: 12, y: 44 },
    { slot: 'CM_L', position: 'CM', x: 34, y: 44 },
    { slot: 'CM_R', position: 'CM', x: 66, y: 44 },
    { slot: 'RM', position: 'RM', x: 88, y: 44 },
    { slot: 'ST', position: 'ST', x: 50, y: 16 },
  ],
}

export type GameNotificationType = 'match' | 'transfer' | 'injury' | 'offer' | 'news' | 'achievement'

export interface GameNotification {
  id: string
  type: GameNotificationType
  title: string
  message: string
  timestamp: string
  read: boolean
  actionUrl?: string
}
