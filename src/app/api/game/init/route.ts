import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { COUNTRIES_DATA, COMPETITIONS_DATA, CLUBS_DATA } from '@/data/gameData'
import { generateAllPlayers } from '@/lib/game/generator'

export async function POST(request: Request) {
  try {
    const { managerName, clubId, userId } = await request.json()

    if (!managerName || !clubId || !userId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() { return cookieStore.getAll() },
          setAll(c) { c.forEach(({ name, value, options }) => cookieStore.set(name, value, options)) },
        },
      }
    )

    // Check if manager already exists
    const { data: existingManager } = await supabase
      .from('managers')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (existingManager) {
      const { data: club } = await supabase.from('clubs').select('*').eq('id', existingManager.current_club_id).single()
      return NextResponse.json({ manager: existingManager, club, exists: true })
    }

    // 1. Insert static game data if not present
    const { data: countryCount } = await supabase.from('countries').select('id', { count: 'exact', head: true })

    if (!countryCount || (countryCount as unknown as number) === 0) {
      // Insert countries
      await supabase.from('countries').insert(COUNTRIES_DATA)

      // Insert competitions
      await supabase.from('competitions').insert(COMPETITIONS_DATA.map(c => ({
        id: c.id,
        name: c.name,
        short_name: c.short_name,
        type: c.type,
        country_id: c.country_id,
        tier: c.tier,
        teams_count: c.teams_count,
        logo_emoji: c.logo_emoji,
        primary_color: c.primary_color,
      })))

      // Insert clubs
      await supabase.from('clubs').insert(CLUBS_DATA.map(club => {
        const [id, name, short_name, country_id, competition_id, reputation, budget, stadium_name, stadium_capacity, founded_year, primary_color, secondary_color, logo_emoji] = club
        return {
          id: id as number,
          name: name as string,
          short_name: short_name as string,
          country_id: country_id as number,
          competition_id: competition_id as number,
          reputation: reputation as number,
          budget: (budget as number) * 1_000_000,
          wage_budget: Math.floor((budget as number) * 1_000_000 * 0.1),
          wage_budget_used: 0,
          stadium_name: stadium_name as string,
          stadium_capacity: stadium_capacity as number,
          founded_year: founded_year as number,
          primary_color: primary_color as string,
          secondary_color: secondary_color as string,
          logo_emoji: logo_emoji as string,
        }
      }))

      // Generate and insert all players
      const allPlayers = generateAllPlayers()
      const batchSize = 100
      for (let i = 0; i < allPlayers.length; i += batchSize) {
        const batch = allPlayers.slice(i, i + batchSize)
        await supabase.from('players').insert(batch)
      }
    }

    // 2. Create a season
    const seasonStart = new Date()
    seasonStart.setMonth(7) // August
    seasonStart.setDate(1)
    const seasonEnd = new Date(seasonStart)
    seasonEnd.setFullYear(seasonEnd.getFullYear() + 1)
    seasonEnd.setMonth(5)
    seasonEnd.setDate(30)

    const seasonName = `${seasonStart.getFullYear()}/${String(seasonEnd.getFullYear()).slice(2)}`

    const { data: season } = await supabase.from('seasons').insert({
      name: seasonName,
      start_date: seasonStart.toISOString().split('T')[0],
      end_date: seasonEnd.toISOString().split('T')[0],
      current_game_date: seasonStart.toISOString().split('T')[0],
      is_active: true,
    }).select().single()

    // 3. Create competition seasons for all leagues
    const leagues = COMPETITIONS_DATA.filter(c => c.type === 'league')
    const compSeasonInserts = leagues.map(c => ({
      competition_id: c.id,
      season_id: season!.id,
      status: 'active',
    }))

    const { data: compSeasons } = await supabase.from('competition_seasons').insert(compSeasonInserts).select()

    // 4. Generate fixtures for each league
    for (const cs of compSeasons ?? []) {
      const competition = COMPETITIONS_DATA.find(c => c.id === cs.competition_id)
      if (!competition) continue

      const leagueClubs = CLUBS_DATA.filter(c => (c[4] as number) === competition.id)
      await generateFixtures(supabase, cs.id, leagueClubs.map(c => c[0] as number), seasonStart)

      // Create standings
      const standingsInserts = leagueClubs.map(c => ({
        competition_season_id: cs.id,
        club_id: c[0] as number,
      }))
      await supabase.from('standings').insert(standingsInserts)
    }

    // 5. Create manager
    const selectedClub = CLUBS_DATA.find(c => (c[0] as number) === clubId)
    if (!selectedClub) return NextResponse.json({ error: 'Club not found' }, { status: 404 })

    const { data: manager } = await supabase.from('managers').insert({
      user_id: userId,
      name: managerName,
      nationality_id: 1,
      age: 42,
      reputation: 65,
      current_club_id: clubId,
      career_start_date: seasonStart.toISOString().split('T')[0],
      preferred_formation: '4-3-3',
    }).select().single()

    // 6. Create default tactics
    await supabase.from('tactics').insert({
      manager_id: manager!.id,
      name: 'Tática Principal',
      formation: '4-3-3',
      mentality: 'balanced',
      press_intensity: 'medium',
      defensive_line: 'normal',
      width: 'normal',
      tempo: 'normal',
      play_through: 'mixed',
      cross_preference: 'mixed',
      player_positions: [],
      is_active: true,
    })

    // 7. Create initial news
    await supabase.from('news').insert({
      headline: `${managerName} é o novo treinador do ${selectedClub[1]}!`,
      content: `${selectedClub[1]} confirmou nesta data a chegada de ${managerName} como novo treinador. O técnico chega com a missão de levar o clube a novos patamares. "Estou muito feliz em estar aqui. É um clube especial e tenho grandes ambições", declarou o novo treinador.`,
      type: 'manager',
      importance: 9,
      club_id: clubId,
    })

    // 8. Create initial sponsorships
    const sponsors = ['SportLife', 'TechBet', 'FuelMax', 'AeroFit']
    await supabase.from('sponsorships').insert([
      {
        club_id: clubId,
        sponsor_name: sponsors[0],
        sponsor_logo_emoji: '💎',
        type: 'kit_main',
        annual_value: 5_000_000,
        start_date: seasonStart.toISOString().split('T')[0],
        end_date: seasonEnd.toISOString().split('T')[0],
        status: 'active',
      },
      {
        club_id: clubId,
        sponsor_name: sponsors[1],
        sponsor_logo_emoji: '📱',
        type: 'official_partner',
        annual_value: 2_000_000,
        start_date: seasonStart.toISOString().split('T')[0],
        end_date: seasonEnd.toISOString().split('T')[0],
        status: 'active',
      },
    ])

    const { data: club } = await supabase.from('clubs').select('*').eq('id', clubId).single()

    return NextResponse.json({ manager, club, season })
  } catch (error) {
    console.error('Game init error:', error)
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}

async function generateFixtures(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  competitionSeasonId: number,
  clubIds: number[],
  seasonStart: Date
) {
  if (clubIds.length < 4) return

  const fixtures: Array<{
    competition_season_id: number
    home_club_id: number
    away_club_id: number
    match_date: string
    round_number: number
    round_name: string
    status: string
    home_score: number
    away_score: number
    attendance: number
    home_formation: string
    away_formation: string
  }> = []

  // Round-robin double fixture
  const teams = [...clubIds]
  const numRounds = (teams.length - 1) * 2
  const matchesPerRound = Math.floor(teams.length / 2)

  if (teams.length % 2 !== 0) teams.push(-1) // phantom team

  const halfSize = teams.length / 2

  for (let round = 0; round < numRounds; round++) {
    const matchDate = new Date(seasonStart)
    matchDate.setDate(matchDate.getDate() + round * 7)
    const dateStr = matchDate.toISOString().split('T')[0]

    const isFirstLeg = round < numRounds / 2
    const roundName = `${round + 1}ª Rodada`

    for (let match = 0; match < halfSize; match++) {
      const home = teams[match]
      const away = teams[teams.length - 1 - match]
      if (home === -1 || away === -1) continue

      const actualHome = isFirstLeg ? (match % 2 === 0 ? home : away) : (match % 2 === 0 ? away : home)
      const actualAway = isFirstLeg ? (match % 2 === 0 ? away : home) : (match % 2 === 0 ? home : away)

      fixtures.push({
        competition_season_id: competitionSeasonId,
        home_club_id: actualHome,
        away_club_id: actualAway,
        match_date: dateStr,
        round_number: round + 1,
        round_name: roundName,
        status: 'scheduled',
        home_score: 0,
        away_score: 0,
        attendance: 0,
        home_formation: '4-3-3',
        away_formation: '4-3-3',
      })
    }

    // Rotate teams (keep teams[0] fixed)
    const last = teams.pop()!
    teams.splice(1, 0, last)
  }

  // Insert in batches
  const batchSize = 50
  for (let i = 0; i < fixtures.length; i += batchSize) {
    await supabase.from('matches').insert(fixtures.slice(i, i + batchSize))
  }
}
