import React from 'react'

interface AvatarSeed {
  playerId: number
  nationality?: string
  size?: number
}

const SKIN_TONES: Record<string, string[]> = {
  br: ['#8D5524','#C68642','#FDBCB4','#F1C27D','#E0AC69'],
  pt: ['#FDBCB4','#F1C27D','#E0AC69','#C68642'],
  ar: ['#FDBCB4','#F1C27D','#E0AC69'],
  ng: ['#4A2912','#6F3A1E','#8D5524','#5C3317'],
  gh: ['#4A2912','#6F3A1E','#8D5524'],
  sn: ['#3D1A0A','#4A2912','#6F3A1E'],
  fr: ['#FDBCB4','#F1C27D','#8D5524','#C68642'],
  es: ['#FDBCB4','#F1C27D','#E0AC69'],
  de: ['#FFE0C8','#FDBCB4','#F1C27D'],
  it: ['#FFE0C8','#FDBCB4','#F1C27D'],
  en: ['#FFE0C8','#FDBCB4','#F1C27D','#E0AC69'],
  mx: ['#C68642','#E0AC69','#F1C27D'],
  co: ['#C68642','#E0AC69','#F1C27D'],
  default: ['#FDBCB4','#F1C27D','#E0AC69','#C68642','#8D5524'],
}

const HAIR_COLORS = ['#1a0a00','#2c1a0e','#3b2314','#8B4513','#D2691E','#FFD700','#B8860B','#696969','#1a1a1a']

function seededHash(n: number): number {
  let x = n ^ (n >> 4)
  x = (x ^ 0xdeadbeef) + (x << 5)
  x = x ^ (x >> 11)
  return Math.abs(x)
}

function pick<T>(arr: T[], seed: number, offset = 0): T {
  return arr[(seededHash(seed + offset * 97) % arr.length)]
}

export function PlayerAvatar({ playerId, nationality, size = 48 }: AvatarSeed) {
  const seed = playerId
  const natKey = (nationality?.toLowerCase().slice(0, 2)) ?? 'default'
  const skins = SKIN_TONES[natKey] ?? SKIN_TONES.default
  const skin = pick(skins, seed, 1)
  const hair = pick(HAIR_COLORS, seed, 2)

  const faceType = seededHash(seed + 3) % 3 // 0=round, 1=oval, 2=square
  const hairStyle = seededHash(seed + 4) % 4 // 0=short, 1=curly, 2=long, 3=bald

  const faceRy = faceType === 0 ? 14 : faceType === 1 ? 16 : 13

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* background circle */}
      <circle cx="24" cy="24" r="23" fill={`${skin}22`} stroke={skin} strokeWidth="1.5"/>
      {/* body/shirt */}
      <ellipse cx="24" cy="42" rx="13" ry="10" fill="#1e3a5f"/>
      {/* neck */}
      <rect x="20" y="30" width="8" height="6" rx="2" fill={skin}/>
      {/* face */}
      <ellipse cx="24" cy="22" rx="12" ry={faceRy} fill={skin}/>
      {/* hair */}
      {hairStyle === 0 && <ellipse cx="24" cy="10" rx="12" ry="7" fill={hair}/>}
      {hairStyle === 1 && (
        <>
          <ellipse cx="24" cy="10" rx="12" ry="7" fill={hair}/>
          {[16,20,24,28,32].map(x => (
            <ellipse key={x} cx={x} cy="9" rx="2.5" ry="3.5" fill={hair}/>
          ))}
        </>
      )}
      {hairStyle === 2 && (
        <>
          <ellipse cx="24" cy="10" rx="12" ry="7" fill={hair}/>
          <rect x="12" y="10" width="4" height="12" rx="2" fill={hair}/>
          <rect x="32" y="10" width="4" height="12" rx="2" fill={hair}/>
        </>
      )}
      {/* eyes */}
      <ellipse cx="19" cy="21" rx="2.5" ry="2" fill="white"/>
      <ellipse cx="29" cy="21" rx="2.5" ry="2" fill="white"/>
      <circle cx="19.5" cy="21" r="1.4" fill="#2c1a0e"/>
      <circle cx="29.5" cy="21" r="1.4" fill="#2c1a0e"/>
      <circle cx="20" cy="20.5" r="0.4" fill="white"/>
      <circle cx="30" cy="20.5" r="0.4" fill="white"/>
      {/* eyebrows */}
      <path d="M16 18.5 Q19 17 22 18.5" stroke={hair} strokeWidth="1.2" strokeLinecap="round" fill="none"/>
      <path d="M26 18.5 Q29 17 32 18.5" stroke={hair} strokeWidth="1.2" strokeLinecap="round" fill="none"/>
      {/* nose */}
      <path d="M24 22 L22.5 26 Q24 27 25.5 26 Z" fill={`${skin}bb`} stroke={`${skin}66`} strokeWidth="0.3"/>
      {/* mouth */}
      <path d="M20 29 Q24 32 28 29" stroke="#c0776e" strokeWidth="1.3" strokeLinecap="round" fill="none"/>
      {/* ears */}
      <ellipse cx="12" cy="22" rx="2" ry="2.5" fill={skin}/>
      <ellipse cx="36" cy="22" rx="2" ry="2.5" fill={skin}/>
    </svg>
  )
}
