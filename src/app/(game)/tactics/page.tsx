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
  const [activeTab, setActiveTab] = useState<'formation' | 'style' | 'positions'>('formation')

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
    const tact = tactics as Tactics & Record<string, string>
    const { error } = await supabase.from('tactics').update({
      formation: tactics.formation,
      mentality: tactics.mentality,
      press_intensity: tactics.press_intensity,
      defensive_line: tactics.defensive_line,
      width: tactics.width,
      tempo: tactics.tempo,
      play_through: tactics.play_through,
      cross_preference: tactics.cross_preference,
      fullback_behavior: tact.fullback_behavior,
      gk_behavior: tact.gk_behavior,
      cb_behavior: tact.cb_behavior,
      dm_behavior: tact.dm_behavior,
      cm_behavior: tact.cm_behavior,
      winger_behavior: tact.winger_behavior,
      st_behavior: tact.st_behavior,
    }).eq('id', tactics.id)

    if (error) toast.error('Erro ao salvar tática')
    else toast.success('Tática salva!')
    setSaving(false)
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Carregando táticas...</div>

  const tabs = [
    { key: 'formation', label: 'Formação' },
    { key: 'style', label: 'Estilo de Jogo' },
    { key: 'positions', label: 'Instruções por Posição' },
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

      {/* Positions Tab */}
      {activeTab === 'positions' && (
        <div className="space-y-4">
          {[
            {
              title: '🧤 Goleiro (GOL)',
              key: 'gk_behavior',
              desc: 'Como o goleiro participa do jogo',
              options: [
                { value: 'sweeper', label: 'Líbero', desc: 'Sai da área para cortar bolas' },
                { value: 'normal', label: 'Normal', desc: 'Posição tradicional' },
                { value: 'distributes', label: 'Distribuidor', desc: 'Prioriza saída de bola com os pés' },
              ],
            },
            {
              title: '🛡️ Zagueiros (ZAG)',
              key: 'cb_behavior',
              desc: 'Instrução para os zagueiros',
              options: [
                { value: 'hold', label: 'Segurar', desc: 'Prioriza não sair da posição' },
                { value: 'pressing', label: 'Pressionar', desc: 'Pressionam o atacante adversário' },
                { value: 'build_up', label: 'Construção', desc: 'Participam da saída de bola' },
                { value: 'aggressive', label: 'Agressivo', desc: 'Marcação dura e antecipação' },
              ],
            },
            {
              title: '🏃 Laterais (LE/LD)',
              key: 'fullback_behavior',
              desc: 'Como os laterais participam do ataque',
              options: [
                { value: 'stay_back', label: '🛡️ Ficar Atrás', desc: 'Posição defensiva, mais segurança' },
                { value: 'overlap', label: '⚡ Sobrepor', desc: 'Sobem ao ataque constantemente' },
                { value: 'invert', label: '🔄 Inverter', desc: 'Entram pelo meio campo' },
                { value: 'rotate', label: '♻️ Revezar', desc: 'Um sobe, outro fica' },
                { value: 'automatic', label: '🤖 Automático', desc: 'Decisão baseada no jogo' },
              ],
            },
            {
              title: '⚙️ Volantes (VOL)',
              key: 'dm_behavior',
              desc: 'Função dos volantes/MDFs',
              options: [
                { value: 'shield', label: 'Escudo', desc: 'Protege a defesa, pouco ataque' },
                { value: 'box_to_box', label: 'Box to Box', desc: 'Participa do ataque e da defesa' },
                { value: 'anchor', label: 'Âncora', desc: 'Fica fixo na frente da defesa' },
                { value: 'pressing', label: 'Pressão', desc: 'Pressiona alto e rouba bolas' },
              ],
            },
            {
              title: '🔗 Meias (MEI/MAT)',
              key: 'cm_behavior',
              desc: 'Função dos meias centrais',
              options: [
                { value: 'playmaker', label: 'Armador', desc: 'Distribui o jogo, faz a bola circular' },
                { value: 'runner', label: 'Corredor', desc: 'Entra na área para finalizar' },
                { value: 'pressing', label: 'Pressão', desc: 'Pressiona adversário constantemente' },
                { value: 'support', label: 'Apoio', desc: 'Dá opção de passe, trabalho de equipe' },
              ],
            },
            {
              title: '🌪️ Pontas (PE/PD)',
              key: 'winger_behavior',
              desc: 'Como os pontas/extremos jogam',
              options: [
                { value: 'wide', label: 'Na Linha', desc: 'Ficam abertos e cruzam' },
                { value: 'cut_inside', label: 'Cortar', desc: 'Entram pelo centro para finalizar' },
                { value: 'support', label: 'Apoio', desc: 'Mais trabalho para o time' },
                { value: 'pressing', label: 'Pressão', desc: 'Pressionam a saída de bola adversária' },
              ],
            },
            {
              title: '⚽ Atacantes (ATA/CA)',
              key: 'st_behavior',
              desc: 'Função dos centroavantes',
              options: [
                { value: 'target', label: 'Referência', desc: 'Busca bolas aéreas e segura a bola' },
                { value: 'pressing', label: 'Caçador', desc: 'Pressiona e cria espaços' },
                { value: 'link_up', label: 'Pivô', desc: 'Liga o meio campo ao ataque' },
                { value: 'poacher', label: 'Artilheiro', desc: 'Fica na área esperando a bola' },
              ],
            },
          ].map(section => {
            const tact = tactics as (Tactics & Record<string, string>) | null
            const curVal = tact?.[section.key] ?? 'normal'
            return (
              <div key={section.key} className="rounded-xl p-4" style={{ background: '#162032', border: '1px solid #243447' }}>
                <div className="text-sm font-bold text-white mb-0.5">{section.title}</div>
                <div className="text-xs text-slate-500 mb-3">{section.desc}</div>
                <div className="flex flex-wrap gap-2">
                  {section.options.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => update(section.key as keyof Tactics, opt.value)}
                      title={opt.desc}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                      style={{
                        background: curVal === opt.value ? 'rgba(34,197,94,0.15)' : '#0f1923',
                        color: curVal === opt.value ? '#22c55e' : '#94a3b8',
                        border: `1px solid ${curVal === opt.value ? '#22c55e' : '#243447'}`,
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
