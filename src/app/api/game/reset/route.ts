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

    // Try the SQL function first (bypasses RLS)
    const { error: rpcError } = await supabase.rpc('reset_career_data', { p_user_id: user.id })

    if (!rpcError) {
      return NextResponse.json({ success: true })
    }

    // Fallback: direct approach
    await supabase.from('managers').delete().eq('user_id', user.id)
    await supabase.from('news').delete().gte('id', 1)
    await supabase.from('matches').update({
      status: 'scheduled', home_score: null, away_score: null, match_data: null, attendance: null
    }).eq('status', 'completed')
    await supabase.from('standings').update({
      played: 0, won: 0, drawn: 0, lost: 0, goals_for: 0, goals_against: 0, points: 0
    }).gt('played', 0)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Reset error:', error)
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
