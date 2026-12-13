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

    // Reset all matches to scheduled with no scores
    await supabase.from('matches').update({
      status: 'scheduled',
      home_score: null,
      away_score: null,
      match_data: null,
      attendance: null,
    }).neq('id', 0)

    // Reset all standings to zero
    await supabase.from('standings').update({
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goals_for: 0,
      goals_against: 0,
      points: 0,
    }).neq('id', 0)

    // Clear all news
    await supabase.from('news').delete().neq('id', 0)

    // Reset manager's current round
    await supabase.from('managers').update({
      current_round: 1,
      budget: 50000000,
    }).eq('user_id', user.id)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Reset error:', error)
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
