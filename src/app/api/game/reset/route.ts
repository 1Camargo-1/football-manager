import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function POST() {
  try {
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

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    // Get manager to find club and season
    const { data: manager } = await supabase
      .from('managers')
      .select('id, club_id, current_season_id')
      .eq('user_id', user.id)
      .single()

    if (manager) {
      // Reset matches for manager's season only
      if (manager.current_season_id) {
        await supabase
          .from('matches')
          .update({ status: 'scheduled', home_score: null, away_score: null, match_data: null, attendance: null })
          .eq('competition_season_id', manager.current_season_id)

        await supabase
          .from('standings')
          .update({ played: 0, won: 0, drawn: 0, lost: 0, goals_for: 0, goals_against: 0, points: 0 })
          .eq('competition_season_id', manager.current_season_id)
      }

      // Also reset all other competition standings and matches (other leagues)
      await supabase
        .from('matches')
        .update({ status: 'scheduled', home_score: null, away_score: null, match_data: null, attendance: null })
        .neq('id', 0)

      await supabase
        .from('standings')
        .update({ played: 0, won: 0, drawn: 0, lost: 0, goals_for: 0, goals_against: 0, points: 0 })
        .neq('id', 0)

      // Clear news for this club
      if (manager.club_id) {
        await supabase.from('news').delete().eq('club_id', manager.club_id)
      }
      await supabase.from('news').delete().neq('id', 0)

      // Delete manager record entirely so setup creates a fresh one
      await supabase.from('managers').delete().eq('user_id', user.id)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Reset error:', error)
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
