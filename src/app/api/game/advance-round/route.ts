import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { poissonRandom, seededRandom, clamp } from '@/lib/utils'

function quickSimulate(homeRating: number, awayRating: number, matchId: number): { home: number; away: number } {
  const rng = seededRandom(matchId * 7 + 31337)
  const homeXG = clamp(1.3 * (homeRating / (awayRating || 70)) * 1.1, 0.3, 4.0)
  const awayXG = clamp(1.3 * (awayRating / (homeRating || 70)), 0.3, 4.0)
  return { home: poissonRandom(homeXG, rng), away: poissonRandom(awayXG, rng) }
}

export async function POST(request: Request) {
  try {
    const { roundNumber, managerClubId } = await request.json()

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

    // Simulate ALL competitions' matches for this round (not just the user's competition)
    const { data: matches } = await supabase
      .from('matches')
      .select('id, home_club_id, away_club_id, competition_season_id')
      .eq('round_number', roundNumber)
      .eq('status', 'scheduled')
      .neq('home_club_id', managerClubId)
      .neq('away_club_id', managerClubId)
      .limit(300)

    if (!matches || matches.length === 0) {
      return NextResponse.json({ simulated: 0 })
    }

    // Gather all unique club IDs to fetch ratings in bulk
    const clubIds = [...new Set(matches.flatMap(m => [m.home_club_id, m.away_club_id]))]
    const { data: playerRows } = await supabase
      .from('players')
      .select('club_id, overall')
      .in('club_id', clubIds)
      .order('overall', { ascending: false })

    // Build rating map per club (avg of top 11)
    const clubPlayers: Record<number, number[]> = {}
    for (const p of playerRows ?? []) {
      if (!clubPlayers[p.club_id]) clubPlayers[p.club_id] = []
      if (clubPlayers[p.club_id].length < 11) clubPlayers[p.club_id].push(p.overall ?? 70)
    }
    const getRating = (clubId: number) => {
      const arr = clubPlayers[clubId]
      if (!arr || arr.length === 0) return 70
      return arr.reduce((s, v) => s + v, 0) / arr.length
    }

    // Simulate all matches and collect results
    const matchUpdates: { id: number; home: number; away: number }[] = []
    for (const match of matches) {
      const homeRating = getRating(match.home_club_id)
      const awayRating = getRating(match.away_club_id)
      const result = quickSimulate(homeRating, awayRating, match.id)
      matchUpdates.push({ id: match.id, home: result.home, away: result.away })
    }

    // Update all match results in parallel batches of 20
    const batchSize = 20
    for (let i = 0; i < matchUpdates.length; i += batchSize) {
      const batch = matchUpdates.slice(i, i + batchSize)
      await Promise.all(
        batch.map(r =>
          supabase.from('matches').update({
            status: 'completed',
            home_score: r.home,
            away_score: r.away,
            attendance: 10000 + Math.floor(Math.random() * 50000),
          }).eq('id', r.id)
        )
      )
    }

    // Collect all standings updates grouped by (competition_season_id, club_id)
    type StandingKey = string
    const updates: Record<StandingKey, { competitionSeasonId: number; clubId: number; gf: number; ga: number; won: number; drawn: number; lost: number }> = {}

    for (const mu of matchUpdates) {
      const match = matches.find(m => m.id === mu.id)!
      const homeWon = mu.home > mu.away
      const awayWon = mu.away > mu.home
      const draw = mu.home === mu.away

      const homeKey = `${match.competition_season_id}_${match.home_club_id}`
      const awayKey = `${match.competition_season_id}_${match.away_club_id}`

      if (!updates[homeKey]) updates[homeKey] = { competitionSeasonId: match.competition_season_id, clubId: match.home_club_id, gf: 0, ga: 0, won: 0, drawn: 0, lost: 0 }
      updates[homeKey].gf += mu.home
      updates[homeKey].ga += mu.away
      updates[homeKey].won += homeWon ? 1 : 0
      updates[homeKey].drawn += draw ? 1 : 0
      updates[homeKey].lost += awayWon ? 1 : 0

      if (!updates[awayKey]) updates[awayKey] = { competitionSeasonId: match.competition_season_id, clubId: match.away_club_id, gf: 0, ga: 0, won: 0, drawn: 0, lost: 0 }
      updates[awayKey].gf += mu.away
      updates[awayKey].ga += mu.home
      updates[awayKey].won += awayWon ? 1 : 0
      updates[awayKey].drawn += draw ? 1 : 0
      updates[awayKey].lost += homeWon ? 1 : 0
    }

    // Apply standings updates in parallel (read-then-increment)
    const standingEntries = Object.values(updates)
    for (let i = 0; i < standingEntries.length; i += batchSize) {
      const batch = standingEntries.slice(i, i + batchSize)
      await Promise.all(
        batch.map(async upd => {
          const { data: standing } = await supabase
            .from('standings')
            .select('id, played, won, drawn, lost, goals_for, goals_against, points')
            .eq('competition_season_id', upd.competitionSeasonId)
            .eq('club_id', upd.clubId)
            .single()
          if (!standing) return
          return supabase.from('standings').update({
            played: standing.played + upd.won + upd.drawn + upd.lost,
            won: standing.won + upd.won,
            drawn: standing.drawn + upd.drawn,
            lost: standing.lost + upd.lost,
            goals_for: standing.goals_for + upd.gf,
            goals_against: standing.goals_against + upd.ga,
            points: standing.points + upd.won * 3 + upd.drawn,
          }).eq('id', standing.id)
        })
      )
    }

    return NextResponse.json({ simulated: matchUpdates.length })
  } catch (error) {
    console.error('advance-round error:', error)
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
