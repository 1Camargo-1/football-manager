import { createClient } from '@supabase/supabase-js'
import { generateAllPlayers } from '../src/lib/game/generator'

const supabase = createClient(
  'https://oikxtnqdtotjgdvivyem.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9pa3h0bnFkdG90amdkdml2eWVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxNjE0MzksImV4cCI6MjExMjczNzQzOX0.PbCvPacfgSnOccV8PUF3UGMIGKf3KlEvGKn8yJT3dLs'
)

const INT_FIELDS = ['overall','potential','pace','shooting','passing','dribbling','defending','physical',
  'gk_diving','gk_handling','gk_kicking','gk_reflexes','gk_speed','gk_positioning',
  'value','weekly_wage','age','jersey_number','form','fitness','injury_duration_days','id','club_id','nationality_id']

function sanitize(p: Record<string, unknown>) {
  const out: Record<string, unknown> = { ...p }
  for (const f of INT_FIELDS) {
    if (out[f] !== undefined && out[f] !== null) {
      out[f] = Math.round(Number(out[f]))
    }
  }
  return out
}

async function main() {
  console.log('Generating players...')
  const players = generateAllPlayers()
  console.log(`Generated ${players.length} players`)

  const cleanPlayers = players.map(p => sanitize(p as Record<string, unknown>))

  const batchSize = 200
  let inserted = 0
  for (let i = 0; i < cleanPlayers.length; i += batchSize) {
    const batch = cleanPlayers.slice(i, i + batchSize)
    const { error } = await supabase.from('players').insert(batch)
    if (error) {
      console.error(`Error at batch ${i}: ${error.message}`)
    } else {
      inserted += batch.length
      console.log(`Inserted ${inserted}/${cleanPlayers.length}`)
    }
  }
  console.log('Done!')
}

main().catch(console.error)
