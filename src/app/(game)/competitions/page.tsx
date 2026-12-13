'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useGameStore } from '@/lib/store'
import { COMPETITIONS_DATA } from '@/data/gameData'

type Standing = {
  id: number; club_id: number; played: number; won: number; drawn: number; lost: number;
  goals_for: number; goals_against: number; points: number;
  club: { name: string; short_name: string; logo_emoji: string };
}

export default function CompetitionsPage() {
  const supabase = createClient()
  const { club } = useGameStore()
  const [selectedCompId, setSelectedCompId] = useState<number | null>(null)
  const [standings, setStandings] = useState<Standing[]>([])
  const [loading, setLoading] = useState(false)

  const leagues = COMPETITIONS_DATA.filter(c => c.type === 'league').slice(0, 20)

  useEffect(() => {
    if (club?.competition_id) setSelectedCompId(club.competition_id)
  }, [club])

  useEffect(() => {
    if (selectedCompId) loadStandings(selectedCompId)
  }, [selectedCompId])

  async function loadStandings(compId: number) {
    setLoading(true)
    const { data: compSeason } = await supabase.from('competition_seasons')
      .select('id').eq('competition_id', compId).single()

    if (!compSeason) { setStandings([]); setLoading(false); return }

    const { data } = await supabase.from('standings')
      .select('*, club:clubs(name,short_name,logo_emoji)')
      .eq('competition_season_id', compSeason.id)
      .order('points', { ascending: false })
      .order('goals_for', { ascending: false })

    setStandings((data ?? []) as Standing[])
    setLoading(false)
  }

  const selectedComp = COMPETITIONS_DATA.find(c => c.id === selectedCompId)

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold text-white">Competições</h1>

      <div className="grid md:grid-cols-3 gap-4">
        {/* League selector */}
        <div className="space-y-1 max-h-screen overflow-y-auto">
          {leagues.map(c => (
            <button key={c.id} onClick={() => setSelectedCompId(c.id)}
              className="w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all"
              style={{
                background: selectedCompId === c.id ? 'rgba(34,197,94,0.1)' : '#162032',
                border: `1px solid ${selectedCompId === c.id ? '#22c55e' : '#243447'}`,
              }}>
              <span className="text-xl">{c.logo_emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-white truncate">{c.name}</div>
                <div className="text-xs text-slate-500">{c.teams_count} equipes</div>
              </div>
            </button>
          ))}
        </div>

        {/* Standings */}
        <div className="md:col-span-2 rounded-xl overflow-hidden" style={{ background: '#162032', border: '1px solid #243447' }}>
          <div className="flex items-center gap-3 p-4 border-b" style={{ borderColor: '#243447' }}>
            {selectedComp && <span className="text-xl">{selectedComp.logo_emoji}</span>}
            <span className="text-sm font-semibold text-white">{selectedComp?.name ?? 'Classificação'}</span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 text-slate-500">Carregando...</div>
          ) : standings.length === 0 ? (
            <div className="flex items-center justify-center py-12 text-slate-500">Sem dados</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr style={{ borderBottom: '1px solid #1c2b3a' }}>
                    {['#', 'Clube', 'J', 'V', 'E', 'D', 'GP', 'GC', 'SG', 'PTS'].map(h => (
                      <th key={h} className="px-2 py-2.5 text-left font-semibold text-slate-500">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {standings.map((s, i) => {
                    const isMyClub = s.club_id === club?.id
                    return (
                      <tr key={s.id}
                        style={{
                          borderBottom: '1px solid #1c2b3a',
                          background: isMyClub ? 'rgba(34,197,94,0.06)' : undefined,
                        }}>
                        <td className="px-2 py-2.5">
                          <span className={`text-xs font-bold ${i < 4 ? 'text-blue-400' : i === standings.length - 1 || i === standings.length - 2 || i === standings.length - 3 ? 'text-red-400' : 'text-slate-500'}`}>
                            {i + 1}
                          </span>
                        </td>
                        <td className="px-2 py-2.5">
                          <div className="flex items-center gap-1.5">
                            <span>{s.club.logo_emoji}</span>
                            <span className={`font-medium truncate max-w-24 ${isMyClub ? 'text-green-400' : 'text-white'}`}>{s.club.short_name}</span>
                          </div>
                        </td>
                        <td className="px-2 py-2.5 text-slate-400">{s.played}</td>
                        <td className="px-2 py-2.5 text-slate-400">{s.won}</td>
                        <td className="px-2 py-2.5 text-slate-400">{s.drawn}</td>
                        <td className="px-2 py-2.5 text-slate-400">{s.lost}</td>
                        <td className="px-2 py-2.5 text-slate-400">{s.goals_for}</td>
                        <td className="px-2 py-2.5 text-slate-400">{s.goals_against}</td>
                        <td className="px-2 py-2.5 text-slate-400">{s.goals_for - s.goals_against}</td>
                        <td className="px-2 py-2.5">
                          <span className="font-black text-white">{s.points}</span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Legend */}
          {standings.length > 0 && (
            <div className="flex gap-4 p-3 border-t text-xs text-slate-600" style={{ borderColor: '#1c2b3a' }}>
              <span><span className="text-blue-400">■</span> Champions</span>
              <span><span className="text-red-400">■</span> Rebaixamento</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
