'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useGameStore } from '@/lib/store'
import { formatDate } from '@/lib/utils'

type NewsItem = { id: number; headline: string; content: string; type: string; importance: number; published_at: string; club_id: number | null }

export default function NewsPage() {
  const supabase = createClient()
  const { club } = useGameStore()
  const [news, setNews] = useState<NewsItem[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<NewsItem | null>(null)
  const [filter, setFilter] = useState<string>('all')

  useEffect(() => { if (club) loadNews() }, [club])

  async function loadNews() {
    const { data } = await supabase.from('news')
      .select('*')
      .or(`club_id.eq.${club?.id},club_id.is.null`)
      .order('importance', { ascending: false })
      .order('published_at', { ascending: false })
      .limit(50)
    setNews((data ?? []) as NewsItem[])
    setLoading(false)
  }

  const filtered = filter === 'all' ? news : news.filter(n => n.type === filter)

  const typeLabel: Record<string, string> = {
    match: '⚽ Partida', transfer: '🔄 Transferência', injury: '🤕 Lesão',
    manager: '👔 Treinador', sponsorship: '💰 Patrocínio', general: '📰 Geral',
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Carregando notícias...</div>

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold text-white">Notícias</h1>

      {/* Filter */}
      <div className="flex flex-wrap gap-2">
        {['all', 'match', 'transfer', 'injury', 'manager', 'sponsorship'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className="px-3 py-1.5 rounded-full text-xs font-medium transition-all"
            style={{
              background: filter === f ? '#22c55e' : '#162032',
              color: filter === f ? '#000' : '#64748b',
              border: `1px solid ${filter === f ? '#22c55e' : '#243447'}`,
            }}>
            {f === 'all' ? 'Todas' : typeLabel[f] ?? f}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* News list */}
        <div className="space-y-2 md:max-h-screen md:overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="text-center py-16 text-slate-500">Nenhuma notícia</div>
          ) : (
            filtered.map(n => (
              <button key={n.id} onClick={() => setSelected(n)}
                className="w-full text-left p-4 rounded-xl transition-all hover:bg-white/5"
                style={{
                  background: selected?.id === n.id ? 'rgba(34,197,94,0.08)' : '#162032',
                  border: `1px solid ${selected?.id === n.id ? '#22c55e' : '#243447'}`,
                }}>
                <div className="flex items-start gap-3">
                  <span className="text-lg flex-shrink-0 mt-0.5">{typeLabel[n.type]?.split(' ')[0] ?? '📰'}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-white leading-snug mb-1">{n.headline}</div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500">{formatDate(n.published_at)}</span>
                      {n.importance >= 8 && <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'rgba(239,68,68,0.15)', color: '#ef4444' }}>Destaque</span>}
                    </div>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Article view */}
        {selected ? (
          <div className="rounded-xl p-5" style={{ background: '#162032', border: '1px solid #243447' }}>
            <div className="mb-1 text-xs text-slate-500">{typeLabel[selected.type] ?? '📰 Notícia'} · {formatDate(selected.published_at)}</div>
            <h2 className="text-lg font-bold text-white mb-4 leading-snug">{selected.headline}</h2>
            <div className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{selected.content}</div>
          </div>
        ) : (
          <div className="hidden md:flex items-center justify-center rounded-xl" style={{ background: '#162032', border: '1px solid #243447', minHeight: 200 }}>
            <span className="text-slate-500 text-sm">Selecione uma notícia para ler</span>
          </div>
        )}
      </div>
    </div>
  )
}
