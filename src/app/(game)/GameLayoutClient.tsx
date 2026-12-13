'use client'
import { useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useGameStore } from '@/lib/store'
import {
  Home, Users, Sliders, Calendar, ArrowLeftRight,
  Newspaper, Trophy, MessageSquare, DollarSign,
  Bell, LogOut, Menu, X, ChevronRight, Settings, GraduationCap
} from 'lucide-react'

const NAV_ITEMS = [
  { href: '/dashboard', icon: Home, label: 'Dashboard', section: 'main' },
  { href: '/squad', icon: Users, label: 'Elenco', section: 'main' },
  { href: '/tactics', icon: Sliders, label: 'Táticas', section: 'main' },
  { href: '/academy', icon: GraduationCap, label: 'Base', section: 'main' },
  { href: '/calendar', icon: Calendar, label: 'Calendário', section: 'main' },
  { href: '/transfers', icon: ArrowLeftRight, label: 'Transferências', section: 'club' },
  { href: '/finances', icon: DollarSign, label: 'Finanças', section: 'club' },
  { href: '/competitions', icon: Trophy, label: 'Competições', section: 'global' },
  { href: '/news', icon: Newspaper, label: 'Notícias', section: 'global' },
  { href: '/inbox', icon: MessageSquare, label: 'Caixa de entrada', section: 'global' },
  { href: '/press', icon: MessageSquare, label: 'Imprensa', section: 'global' },
  { href: '/settings', icon: Settings, label: 'Configurações', section: 'global' },
]

function NavItem({ href, icon: Icon, label, active }: { href: string; icon: React.ComponentType<{ size?: number; className?: string }>; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 px-3 py-2 rounded-r-lg text-sm font-medium transition-all relative"
      style={active ? {
        background: 'linear-gradient(90deg, rgba(34,197,94,0.12) 0%, rgba(34,197,94,0.04) 100%)',
        color: '#22c55e',
        borderLeft: '2px solid #22c55e',
        marginLeft: '-1px',
      } : {
        color: '#3d5a73',
        borderLeft: '2px solid transparent',
        marginLeft: '-1px',
      }}
      onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.color = '#94a3b8' }}
      onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.color = '#3d5a73' }}
    >
      <Icon size={15} />
      <span>{label}</span>
      {active && <ChevronRight size={11} className="ml-auto" style={{ opacity: 0.4 }} />}
    </Link>
  )
}

export default function GameLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const { club, manager, unreadCount } = useGameStore()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = async () => {
    await supabase.auth.signOut()
    useGameStore.getState().reset()
    router.push('/')
  }

  const sections = [
    { key: 'main', label: 'Meu Clube' },
    { key: 'club', label: 'Gestão' },
    { key: 'global', label: 'Global' },
  ]

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Club header */}
      <div className="relative overflow-hidden" style={{ borderBottom: '1px solid #111f2e' }}>
        <div className="absolute inset-0 opacity-10" style={{ background: 'linear-gradient(135deg, #22c55e, transparent)' }} />
        <div className="relative p-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
              style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)' }}>
              {club?.logo_emoji ?? '⚽'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-black text-white truncate leading-tight">{club?.name ?? 'Carregando...'}</div>
              <div className="text-xs mt-0.5 truncate" style={{ color: '#3d5a73' }}>{manager?.name ?? ''}</div>
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-3 pl-1" style={{ scrollbarWidth: 'none' }}>
        {sections.map(section => {
          const items = NAV_ITEMS.filter(i => i.section === section.key)
          return (
            <div key={section.key} className="mb-4">
              <div className="text-xs font-black tracking-widest uppercase px-3 mb-1" style={{ color: '#1e3348' }}>
                {section.label}
              </div>
              <div>
                {items.map(item => (
                  <NavItem
                    key={item.href}
                    href={item.href}
                    icon={item.icon}
                    label={item.label}
                    active={pathname === item.href || pathname?.startsWith(item.href + '/')}
                  />
                ))}
              </div>
            </div>
          )
        })}
      </nav>

      <div className="p-3" style={{ borderTop: '1px solid #111f2e' }}>
        <Link href="/inbox" className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all mb-1"
          style={{ color: '#3d5a73' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#94a3b8'; (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.03)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#3d5a73'; (e.currentTarget as HTMLElement).style.background = '' }}>
          <Bell size={15} />
          <span>Notificações</span>
          {unreadCount > 0 && (
            <span className="ml-auto text-xs px-1.5 py-0.5 rounded-full font-black" style={{ background: '#22c55e', color: '#000' }}>
              {unreadCount}
            </span>
          )}
        </Link>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all"
          style={{ color: '#3d5a73' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#ef4444'; (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.08)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#3d5a73'; (e.currentTarget as HTMLElement).style.background = '' }}
        >
          <LogOut size={15} />
          <span>Sair</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#060d16' }}>
      <aside className="hidden lg:flex flex-col w-56 flex-shrink-0" style={{ background: '#080f1a', borderRight: '1px solid #0f1f2e' }}>
        <SidebarContent />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 flex flex-col w-64 h-full border-r" style={{ background: '#0f1923', borderColor: '#1c2b3a' }}>
            <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: '#1c2b3a' }}>
              <span className="text-sm font-bold text-white">Menu</span>
              <button onClick={() => setSidebarOpen(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="lg:hidden flex items-center gap-3 px-4 py-3 border-b" style={{ background: '#0f1923', borderColor: '#1c2b3a' }}>
          <button onClick={() => setSidebarOpen(true)} className="text-slate-400 hover:text-white">
            <Menu size={20} />
          </button>
          <span className="text-sm font-bold text-white">{club?.short_name ?? 'Football Manager'}</span>
        </div>

        <main className="flex-1 overflow-y-auto p-4 lg:p-6" style={{ background: '#060d16' }}>
          {children}
        </main>
      </div>
    </div>
  )
}
