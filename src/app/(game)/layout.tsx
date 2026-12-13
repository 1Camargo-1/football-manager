import { Suspense } from 'react'
import GameLayoutClient from './GameLayoutClient'

export default function GameLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={
      <div style={{ background: '#080c14', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ color: '#64748b', fontSize: '14px' }}>Carregando...</span>
      </div>
    }>
      <GameLayoutClient>{children}</GameLayoutClient>
    </Suspense>
  )
}
