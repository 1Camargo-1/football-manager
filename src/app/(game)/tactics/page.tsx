'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useGameStore } from '@/lib/store'
import { FORMATIONS } from '@/types/game'
import type { Tactics } from '@/types/game'
import toast from 'react-hot-toast'

type MentalityOption = { value: string; label: string; desc: string }
const MENTALITIES: MentalityOption[] = [
  { value: 'defensive', label: 'Defensivo', desc: 'Prioriza não sofrer gols' },
  { value: 'cautious', label: 'Cauteloso', desc: 'Equilibrado com foco na defesa' },
  { value: 'balanced', label: 'Equilibrado', desc: 'Equilíbrio entre ataque e defesa' },
  { value: 'positive', label: 'Positivo', desc: 'Mais ofensivo, sem abrir mão da organização' },
  { value: 'attacking', label: 'Ofensivo', desc: 'Prioriza marcar gols' },
  { value: 'allout_attack', label: 'Ataque Total', desc: 'Máximo ofensivo, grande risco' },
]

function FormationPitch({ formation, selectedFormation, onSelect }: {
  formation: string; selectedFormation: string; onSelect: (f: string) => void
}) {
  const isSelected = formation === selectedFormation
  const layout = FORMATIONS[formation]

  return (
    <button
      onClick={() => onSelect(formation)}
      className="flex flex-col items-center gap-2 p-3 rounded-xl transition-all"
      style={{
        background: isSelected ? 'rgba(34,197,94,0.12)' : '#162032',
        border: `1px solid ${isSelected ? '#22c55e' : '#243447'}`,
      }}
    >
      <div className="text-sm font-bold" style={{ color: isSelected ? '#22c55e' : '#94a3b8' }}>{formation}</div>
      {/* Mini pitch visualization */}
      <div className="w-16 h-24 rounded relative overflow-hidden" style={{ background: '#1a4a2e' }}>
        {layout?.map((slot, i) => (
          <div
            key={i}
            className="absolute w-2.5 h-2.5 rounded-full border border-white/20"
            style={{
              background: slot.position === 'GK' ? '#f59e0b' : slot.position.startsWith('C') || slot.position.startsWith('D') ? '#3b82f6' : slot.position.startsWith('M') || slot.position.startsWith('C') ? '#22c55e' : '#ef4444',
              left: `${slot.x * 100 - 5}%`,
              top: `${(1 - slot.y) * 100 - 5}%`,
            }}
          />
        ))}
      </div>
    </button>
  )
}

export default function TacticsPage() {
  const supabase = createClient()
  const { club, manager } = useGameStore()
  const [tactics, setTactics] = useState<Tactics | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<'formation' | 'style' | 'fullbacks'>('formation')

  useEffect(() => { if (club && manager) loadTactics() }, [club, manager])

  async function loadTactics() {
    const { data } = await supabase.from('tactics').select('*').eq('manager_id', manager?.id).eq('is_active', true).single()
    if (data) setTactics(data as Tactics)
    setLoading(false)
  }

  const update = (key: keyof Tactics, value: string) => {
    if (!tactics) return
    setTactics({ ...tactics, [key]: value })
  }

  const save = async () => {
    if (!tactics) return
    setSaving(true)
    const { error } = await supabase.from('tactics').update({
      formation: tactics.formation,
      mentality: tactics.mentality,
      press_intensity: tactics.press_intensity,
      defensive_line: tactics.defensive_line,
      width: tactics.width,
      tempo: tactics.tempo,
      play_through: tactics.play_through,
      cross_preference: tactics.cross_preference,
      fullback_behavior: tactics.fullback_behavior,
    }).eq('id', tactics.id)

    if (error) toast.error('Erro ao salvar tática')
    else toast.success('Tática salva!')
    setSaving(false)
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Carregando táticas...</div>

  const tabs = [
    { key: 'formation', label: 'Formação' },
    { key: 'style', label: 'Estilo de Jogo' },
    { key: 'fullbacks', label: 'Laterais' },
  ]

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Táticas</h1>
        <button
          onClick={save}
          disabled={saving}
          className="px-5 py-2 rounded-lg text-sm font-semibold transition-all disabled:opacity-50"
          style={{ background: '#22c55e', color: '#000' }}
        >
          {saving ? 'Salvando...' : 'Salvar Tática'}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-lg" style={{ background: '#162032' }}>
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key as typeof activeTab)}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${
              activeTab === t.key ? 'text-black' : 'text-slate-400 hover:text-slate-200'
            }`}
            style={activeTab === t.key ? { background: '#22c55e' } : {}}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Formation Tab */}
      {activeTab === 'formation' && (
        <div className="space-y-5">
          <div>
            <div className="text-sm font-semibold text-white mb-3">Formação</div>
            <div className="grid grid-cols-4 md:grid-cols-7 gap-2">
              {Object.keys(FORMATIONS).map(f => (
                <FormationPitch key={f} formation={f} selectedFormation={tactics?.formation ?? '4-3-3'} onSelect={f2 => update('formation', f2)} />
              ))}
            </div>
          </div>

          <div>
            <div className="text-sm font-semibold text-white mb-3">Mentalidade</div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {MENTALITIES.map(m => (
                <button
                  key={m.value}
                  onClick={() => update('mentality', m.value)}
                  className="p-3 rounded-xl text-left transition-all"
                  style={{
                    background: tactics?.mentality === m.value ? 'rgba(34,197,94,0.12)' : '#162032',
                    border: `1px solid ${tactics?.mentality === m.value ? '#22c55e' : '#243447'}`,
                  }}
                >
                  <div className="text-sm font-semibold" style={{ color: tactics?.mentality === m.value ? '#22c55e' : '#fff' }}>{m.label}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{m.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Style Tab */}
      {activeTab === 'style' && (
        <div className="space-y-5">
          {[
            {
              key: 'press_intensity' as keyof Tactics,
              label: 'Pressão',
              desc: 'Intensidade de pressão ao adversário',
              options: [
                { value: 'low', label: 'Baixa' },
                { value: 'medium', label: 'Média' },
                { value: 'high', label: 'Alta' },
                { value: 'very_high', label: 'Muito Alta' },
              ],
            },
            {
              key: 'defensive_line' as keyof Tactics,
              label: 'Linha Defensiva',
              desc: 'Altura em que a defesa se posiciona',
              options: [
                { value: 'very_deep', label: 'Muito Recuada' },
                { value: 'deep', label: 'Recuada' },
                { value: 'normal', label: 'Normal' },
                { value: 'high', label: 'Alta' },
                { value: 'very_high', label: 'Muito Alta' },
              ],
            },
            {
              key: 'width' as keyof Tactics,
              label: 'Amplitude',
              desc: 'Largura do time em campo',
              options: [
                { value: 'narrow', label: 'Fechado' },
                { value: 'normal', label: 'Normal' },
                { value: 'wide', label: 'Aberto' },
              ],
            },
            {
              key: 'tempo' as keyof Tactics,
              label: 'Ritmo',
              desc: 'Velocidade de circulação de bola',
              options: [
                { value: 'slow', label: 'Lento' },
                { value: 'normal', label: 'Normal' },
                { value: 'fast', label: 'Rápido' },
              ],
            },
            {
              key: 'play_through' as keyof Tactics,
              label: 'Jogo pelas',
              desc: 'Por onde o time prefere construir',
              options: [
                { value: 'flanks', label: 'Flancos' },
                { value: 'center', label: 'Centro' },
                { value: 'mixed', label: 'Misto' },
              ],
            },
            {
              key: 'cross_preference' as keyof Tactics,
              label: 'Cruzamento',
              desc: 'Estilo de cruzamento',
              options: [
                { value: 'early', label: 'Precoce' },
                { value: 'mixed', label: 'Misto' },
                { value: 'late', label: 'Atrasado' },
              ],
            },
          ].map(setting => (
            <div key={setting.key} className="rounded-xl p-4" style={{ background: '#162032', border: '1px solid #243447' }}>
              <div className="text-sm font-semibold text-white mb-0.5">{setting.label}</div>
              <div className="text-xs text-slate-500 mb-3">{setting.desc}</div>
              <div className="flex flex-wrap gap-2">
                {setting.options.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => update(setting.key, opt.value)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                    style={{
                      background: tactics?.[setting.key] === opt.value ? '#22c55e' : '#0f1923',
                      color: tactics?.[setting.key] === opt.value ? '#000' : '#94a3b8',
                      border: `1px solid ${tactics?.[setting.key] === opt.value ? '#22c55e' : '#243447'}`,
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Fullbacks Tab */}
      {activeTab === 'fullbacks' && (
        <div className="space-y-4">
          <div className="rounded-xl p-5" style={{ background: '#162032', border: '1px solid #243447' }}>
            <div className="text-sm font-semibold text-white mb-1">Comportamento dos Laterais</div>
            <div className="text-xs text-slate-500 mb-4">Define como os laterais participam do ataque e defesa</div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                {
                  value: 'stay_back',
                  label: '🛡️ Ficar Atrás',
                  desc: 'Laterais mantêm posição defensiva. Mais segurança, menos opções de ataque.',
                },
                {
                  value: 'overlap',
                  label: '⚡ Sobrepor',
                  desc: 'Laterais sobem ao ataque constantemente. Mais opções nas pontas, maior risco.',
                },
                {
                  value: 'invert',
                  label: '🔄 Inverter',
                  desc: 'Laterais entram pelo meio enquanto os pontas ficam abertos.',
                },
                {
                  value: 'rotate',
                  label: '♻️ Revezar',
                  desc: 'Um lateral sobe e o outro fica. Equilíbrio inteligente.',
                },
                {
                  value: 'automatic',
                  label: '🤖 Automático',
                  desc: 'Laterais tomam decisões baseados na situação do jogo.',
                },
              ].map(opt => (
                <button
                  key={opt.value}
                  onClick={() => update('fullback_behavior' as keyof Tactics, opt.value)}
                  className="p-4 rounded-xl text-left transition-all"
                  style={{
                    background: (tactics as { fullback_behavior?: string })?.fullback_behavior === opt.value ? 'rgba(34,197,94,0.12)' : '#0f1923',
                    border: `1px solid ${(tactics as { fullback_behavior?: string })?.fullback_behavior === opt.value ? '#22c55e' : '#243447'}`,
                  }}
                >
                  <div className="text-sm font-semibold mb-1" style={{ color: (tactics as { fullback_behavior?: string })?.fullback_behavior === opt.value ? '#22c55e' : '#fff' }}>
                    {opt.label}
                  </div>
                  <div className="text-xs text-slate-500">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
