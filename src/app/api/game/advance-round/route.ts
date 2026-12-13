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
    const { competitionSeasonId, roundNumber, managerClubId } = await request.json()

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

    // Get all pending matches for this round (excluding user's own match which is handled separately)
    const { data: matches } = await supabase
      .from('matches')
      .select('id, home_club_id, away_club_id, competition_season_id')
      .eq('competition_season_id', competitionSeasonId)
      .eq('round_number', roundNumber)
      .eq('status', 'scheduled')
      .neq('home_club_id', managerClubId)
      .neq('away_club_id', managerClubId)

    if (!matches || matches.length === 0) {
      return NextResponse.json({ simulated: 0 })
    }

    // For each match, get team ratings and simulate
    let simulated = 0
    for (const match of matches) {
      const [{ data: hp }, { data: ap }] = await Promise.all([
        supabase.from('players').select('overall').eq('club_id', match.home_club_id).order('overall', { ascending: false }).limit(11),
        supabase.from('players').select('overall').eq('club_id', match.away_club_id).order('overall', { ascending: false }).limit(11),
      ])

      const homeRating = (hp ?? []).reduce((s, p) => s + (p.overall ?? 70), 0) / Math.max(1, (hp ?? []).length) || 70
      const awayRating = (ap ?? []).reduce((s, p) => s + (p.overall ?? 70), 0) / Math.max(1, (ap ?? []).length) || 70

      const { home: homeScore, away: awayScore } = quickSimulate(homeRating, awayRating, match.id)

      await supabase.from('matches').update({
        status: 'completed',
        home_score: homeScore,
        away_score: awayScore,
        attendance: 15000 + Math.floor(Math.random() * 40000),
      }).eq('id', match.id)

      // Update standings
      const homeWon = homeScore > awayScore
      const awayWon = awayScore > homeScore
      const draw = homeScore === awayScore

      for (const [clubId, gf, ga, won, drawn, lost] of [
        [match.home_club_id, homeScore, awayScore, homeWon ? 1 : 0, draw ? 1 : 0, awayWon ? 1 : 0],
        [match.away_club_id, awayScore, homeScore, awayWon ? 1 : 0, draw ? 1 : 0, homeWon ? 1 : 0],
      ] as [number, number, number, number, number, number][]) {
        const { data: standing } = await supabase.from('standings').select('*').eq('competition_season_id', match.competition_season_id).eq('club_id', clubId).single()
        if (standing) {
          await supabase.from('standings').update({
            played: standing.played + 1,
            won: standing.won + won,
            drawn: standing.drawn + drawn,
            lost: standing.lost + lost,
            goals_for: standing.goals_for + gf,
            goals_against: standing.goals_against + ga,
            points: standing.points + (won ? 3 : drawn ? 1 : 0),
          }).eq('id', standing.id)
        }
      }

      simulated++
    }

    return NextResponse.json({ simulated })
  } catch (error) {
    console.error('advance-round error:', error)
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
