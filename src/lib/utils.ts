import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(value: number): string {
  if (value >= 1_000_000_000) return `€${(value / 1_000_000_000).toFixed(1)}B`
  if (value >= 1_000_000) return `€${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `€${(value / 1_000).toFixed(0)}K`
  return `€${value}`
}

export function formatWage(weekly: number): string {
  if (weekly >= 1_000_000) return `€${(weekly / 1_000_000).toFixed(1)}M/wk`
  if (weekly >= 1_000) return `€${(weekly / 1_000).toFixed(0)}K/wk`
  return `€${weekly}/wk`
}

export const BR_POSITIONS: Record<string, string> = {
  GK: 'GOL', CB: 'ZAG', LB: 'LE', RB: 'LD', LWB: 'LE', RWB: 'LD',
  CDM: 'VOL', CM: 'MEI', CAM: 'MAT', LM: 'MEI', RM: 'MEI', DM: 'VOL', AM: 'MAT',
  LW: 'PE', RW: 'PD', ST: 'ATA', CF: 'CA', SS: 'SAG',
}
export function toBRPosition(pos: string): string {
  return BR_POSITIONS[pos] ?? pos
}

export function getPositionColor(position: string): string {
  if (position === 'GK') return 'text-yellow-400'
  if (['CB','LB','RB','LWB','RWB'].includes(position)) return 'text-blue-400'
  if (['CDM','CM','CAM','LM','RM'].includes(position)) return 'text-green-400'
  return 'text-red-400'
}

export function getPositionGroup(position: string): 'GK' | 'DEF' | 'MID' | 'ATT' {
  if (position === 'GK') return 'GK'
  if (['CB','LB','RB','LWB','RWB'].includes(position)) return 'DEF'
  if (['CDM','CM','CAM','LM','RM'].includes(position)) return 'MID'
  return 'ATT'
}

export function getRatingColor(rating: number): string {
  if (rating >= 85) return 'text-yellow-400'
  if (rating >= 75) return 'text-green-400'
  if (rating >= 65) return 'text-blue-400'
  return 'text-slate-400'
}

export function getRatingBg(rating: number): string {
  if (rating >= 85) return 'bg-yellow-400/20 text-yellow-400 border-yellow-400/30'
  if (rating >= 75) return 'bg-green-500/20 text-green-400 border-green-400/30'
  if (rating >= 65) return 'bg-blue-500/20 text-blue-400 border-blue-400/30'
  return 'bg-slate-500/20 text-slate-400 border-slate-400/30'
}

export function getAttrColor(value: number): string {
  if (value >= 85) return '#f59e0b'
  if (value >= 75) return '#22c55e'
  if (value >= 65) return '#3b82f6'
  if (value >= 50) return '#8b5cf6'
  return '#64748b'
}

export function formatDate(date: string | Date): string {
  const d = new Date(date)
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function formatShortDate(date: string | Date): string {
  const d = new Date(date)
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

export function daysUntil(date: string | Date): number {
  const target = new Date(date)
  const now = new Date()
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
}

export function getMatchResult(clubId: number, homeId: number, awayId: number, homeScore: number, awayScore: number): 'W' | 'D' | 'L' {
  const isHome = clubId === homeId
  const scored = isHome ? homeScore : awayScore
  const conceded = isHome ? awayScore : homeScore
  if (scored > conceded) return 'W'
  if (scored === conceded) return 'D'
  return 'L'
}

export function seededRandom(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff
    return (s >>> 0) / 0xffffffff
  }
}

export function weightedRandom(weights: number[], rng: () => number): number {
  const total = weights.reduce((a, b) => a + b, 0)
  let r = rng() * total
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i]
    if (r <= 0) return i
  }
  return weights.length - 1
}

export function poissonRandom(lambda: number, rng: () => number): number {
  const L = Math.exp(-lambda)
  let k = 0
  let p = 1
  do {
    k++
    p *= rng()
  } while (p > L)
  return k - 1
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

export function getOrdinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

export const FORMATION_NAMES = [
  '4-4-2', '4-3-3', '4-2-3-1', '3-5-2', '3-4-3',
  '5-3-2', '5-4-1', '4-1-4-1', '4-5-1', '4-3-2-1',
  '4-4-2 Diamond', '3-6-1'
] as const
