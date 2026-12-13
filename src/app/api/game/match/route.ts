import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { simulateMatch } from '@/lib/game/engine'
import { generateMatchNews } from '@/lib/game/newsGenerator'
import type { Match, Club, Player, Tactics } from '@/types/game'

export async function POST(request: Request) {
  try {
    const { matchId, managerClubId } = await request.json()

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

    // Get match details
    const { data: match, error: matchError } = await supabase
      .from('matches')
      .select('*, home_club:clubs!home_club_id(*), away_club:clubs!away_club_id(*)')
      .eq('id', matchId)
      .single()

    if (matchError || !match) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 })
    }

    if (match.status === 'completed') {
      return NextResponse.json({ match, alreadyPlayed: true })
    }

    // Get players for both teams
    const [{ data: homePlayers }, { data: awayPlayers }] = await Promise.all([
      supabase.from('players').select('*').eq('club_id', match.home_club_id).order('overall', { ascending: false }).limit(16),
      supabase.from('players').select('*').eq('club_id', match.away_club_id).order('overall', { ascending: false }).limit(16),
    ])

    // Get tactics for user's club
    let userTactics: Tactics | null = null
    if (managerClubId === match.home_club_id || managerClubId === match.away_club_id) {
      const { data: manager } = await supabase
        .from('managers')
        .select('id')
        .eq('current_club_id', managerClubId)
        .single()

      if (manager) {
        const { data: tactics } = await supabase
          .from('tactics')
          .select('*')
          .eq('manager_id', manager.id)
          .eq('is_active', true)
          .single()

        userTactics = tactics
      }
    }

    const homeRating = (homePlayers ?? []).slice(0, 11).reduce((s, p) => s + p.overall, 0) / 11 || 70
    const awayRating = (awayPlayers ?? []).slice(0, 11).reduce((s, p) => s + p.overall, 0) / 11 || 70

    const result = simulateMatch({
      match: match as Match,
      homeTeam: {
        clubId: match.home_club_id,
        clubName: match.home_club?.name ?? '',
        rating: homeRating,
        attackRating: homeRating,
        defenseRating: homeRating,
        midRating: homeRating,
        tactics: managerClubId === match.home_club_id ? userTactics ?? undefined : undefined,
        players: (homePlayers ?? []) as Player[],
      },
      awayTeam: {
        clubId: match.away_club_id,
        clubName: match.away_club?.name ?? '',
        rating: awayRating,
        attackRating: awayRating,
        defenseRating: awayRating,
        midRating: awayRating,
        tactics: managerClubId === match.away_club_id ? userTactics ?? undefined : undefined,
        players: (awayPlayers ?? []) as Player[],
      },
      isUserTeam: managerClubId === match.home_club_id ? 'home' : managerClubId === match.away_club_id ? 'away' : null,
    })

    // Update match in DB
    const { data: updatedMatch } = await supabase.from('matches').update({
      status: 'completed',
      home_score: result.homeScore,
      away_score: result.awayScore,
      attendance: match.home_club?.stadium_capacity ? Math.floor(match.home_club.stadium_capacity * (0.5 + Math.random() * 0.5)) : 25000,
      match_data: result.matchData,
    }).eq('id', matchId).select().single()

    // Update standings
    await updateStandings(supabase, match, result.homeScore, result.awayScore)

    // Generate news article
    const news = generateMatchNews(
      { ...match, ...result, match_data: result.matchData } as unknown as Match,
      match.home_club as Club,
      match.away_club as Club
    )

    await supabase.from('news').insert({
      headline: news.headline,
      content: news.content,
      type: 'match',
      importance: 7,
      club_id: managerClubId,
      match_id: matchId,
    })

    return NextResponse.json({
      match: updatedMatch,
      homeScore: result.homeScore,
      awayScore: result.awayScore,
      matchData: result.matchData,
    })
  } catch (error) {
    console.error('Match simulation error:', error)
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function updateStandings(supabase: any, match: Match & { home_club: Club; away_club: Club }, homeScore: number, awayScore: number) {
  const homeWon = homeScore > awayScore
  const awayWon = awayScore > homeScore
  const draw = homeScore === awayScore

  const updates = [
    {
      club_id: match.home_club_id,
      won: homeWon ? 1 : 0,
      drawn: draw ? 1 : 0,
      lost: awayWon ? 1 : 0,
      goals_for: homeScore,
      goals_against: awayScore,
      points: homeWon ? 3 : draw ? 1 : 0,
    },
    {
      club_id: match.away_club_id,
      won: awayWon ? 1 : 0,
      drawn: draw ? 1 : 0,
      lost: homeWon ? 1 : 0,
      goals_for: awayScore,
      goals_against: homeScore,
      points: awayWon ? 3 : draw ? 1 : 0,
    },
  ]

  for (const update of updates) {
    const { data: current } = await supabase
      .from('standings')
      .select('*')
      .eq('competition_season_id', match.competition_season_id)
      .eq('club_id', update.club_id)
      .single()

    if (current) {
      await supabase.from('standings').update({
        played: current.played + 1,
        won: current.won + update.won,
        drawn: current.drawn + update.drawn,
        lost: current.lost + update.lost,
        goals_for: current.goals_for + update.goals_for,
        goals_against: current.goals_against + update.goals_against,
        points: current.points + update.points,
      }).eq('id', current.id)
    }
  }
}
