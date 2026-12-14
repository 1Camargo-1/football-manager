'use client'
import { useState, useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useGameStore } from '@/lib/store'
import { createClient } from '@/lib/supabase/client'
import {
  LayoutDashboard, Users, Settings2, CalendarDays, Repeat2,
  Newspaper, Trophy, Mail, Mic2, GraduationCap, LogOut, Menu, X, Bell, ChevronRight,
} from 'lucide-react'

const NAV_ITEMS = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', section: 'clube' },
  { href: '/squad', icon: Users, label: 'Elenco', section: 'clube' },
  { href: '/tactics', icon: Settings2, label: 'Táticas', section: 'clube' },
  { href: '/academy', icon: GraduationCap, label: 'Base', section: 'clube' },
  { href: '/calendar', icon: CalendarDays, label: 'Calendário', section: 'clube' },
  { href: '/transfers', icon: Repeat2, label: 'Transferências', section: 'gestao' },
  { href: '/finances', icon: Trophy, label: 'Finanças', section: 'gestao' },
  { href: '/competitions', icon: Trophy, label: 'Competições', section: 'global' },
  { href: '/news', icon: Newspaper, label: 'Notícias', section: 'global' },
  { href: '/inbox', icon: Mail, label: 'Caixa de entrada', section: 'global' },
  { href: '/press', icon: Mic2, label: 'Imprensa', section: 'global' },
  { href: '/settings', icon: Settings2, label: 'Configurações', section: 'global' },
]

const SECTIONS = [
  { key: 'clube', label: 'Meu Clube' },
  { key: 'gestao', label: 'Gestão' },
  { key: 'global', label: 'Global' },
]

export default function GameLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const { club, manager, reset, unreadCount } = useGameStore()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [hoveredHref, setHoveredHref] = useState<string | null>(null)

  async function handleLogout() {
    await supabase.auth.signOut()
    reset()
    if (typeof window !== 'undefined') localStorage.clear()
    window.location.href = '/'
  }

  function NavItem({ href, icon: Icon, label, active }: {
    href: string
    icon: React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>
    label: string
    active: boolean
  }) {
    const hovered = hoveredHref === href
    return (
      <Link href={href}
        onClick={() => setSidebarOpen(false)}
        onMouseEnter={() => setHoveredHref(href)}
        onMouseLeave={() => setHoveredHref(null)}
        className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold transition-all relative"
        style={active ? {
          color: '#00e676',
          background: 'linear-gradient(90deg, rgba(0,230,118,0.1) 0%, transparent 100%)',
          borderLeft: '3px solid #00e676',
        } : hovered ? {
          color: '#c8dce8',
          background: 'rgba(255,255,255,0.04)',
          borderLeft: '3px solid rgba(255,255,255,0.1)',
        } : {
          color: '#6b8fa8',
          borderLeft: '3px solid transparent',
        }}
      >
        <Icon size={15} style={{ color: active ? '#00e676' : hovered ? '#c8dce8' : '#4a7a9b' }} />
        <span style={{ letterSpacing: '0.01em' }}>{label}</span>
        {active && <ChevronRight size={11} className="ml-auto" style={{ color: '#00e676', opacity: 0.6 }} />}
      </Link>
    )
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full select-none">
      {/* Club Header - EA FC style */}
      <div className="relative overflow-hidden px-4 py-5" style={{ borderBottom: '1px solid #0d1f2e' }}>
        {/* Background pitch lines */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 24px, #00e676 24px, #00e676 25px)',
        }} />
        <div className="absolute inset-0" style={{
          background: 'radial-gradient(ellipse at 50% 0%, rgba(0,230,118,0.08) 0%, transparent 70%)',
        }} />
        <div className="relative flex flex-col items-center gap-2 text-center">
          {/* Club badge */}
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl"
            style={{
              background: 'linear-gradient(135deg, #0d2035 0%, #0a1a2b 100%)',
              border: '1.5px solid rgba(0,230,118,0.2)',
              boxShadow: '0 0 20px rgba(0,230,118,0.08)',
            }}>
            {club?.logo_emoji ?? '⚽'}
          </div>
          <div>
            <div className="text-sm font-black text-white leading-tight">{club?.name ?? '...'}</div>
            <div className="text-xs mt-0.5" style={{ color: '#5a8099' }}>{manager?.name ?? ''}</div>
          </div>
          {/* EA FC style rating badge */}
          <div className="flex items-center gap-1.5 mt-1">
            <div className="text-xs px-2 py-0.5 rounded font-black" style={{ background: 'rgba(0,230,118,0.1)', color: '#00e676', border: '1px solid rgba(0,230,118,0.2)' }}>
              Treinador
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3" style={{ scrollbarWidth: 'none' }}>
        {SECTIONS.map(section => {
          const items = NAV_ITEMS.filter(i => i.section === section.key)
          return (
            <div key={section.key} className="mb-3">
              <div className="px-4 pb-1 text-xs font-black tracking-[0.15em] uppercase" style={{ color: '#3a6080' }}>
                {section.label}
              </div>
              {items.map(item => (
                <NavItem key={item.href} href={item.href} icon={item.icon} label={item.label}
                  active={pathname === item.href || (pathname?.startsWith(item.href + '/') ?? false)}
                />
              ))}
            </div>
          )
        })}
      </nav>

      {/* Bottom */}
      <div className="px-2 py-3 space-y-0.5" style={{ borderTop: '1px solid #0d1f2e' }}>
        <Link href="/inbox"
          className="flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-semibold transition-all hover:bg-white/5"
          style={{ color: '#6b8fa8' }}
        >
          <Bell size={15} style={{ color: '#4a7a9b' }} />
          <span>Notificações</span>
          {unreadCount > 0 && (
            <span className="ml-auto text-xs px-1.5 py-0.5 rounded font-black" style={{ background: '#00e676', color: '#000' }}>
              {unreadCount}
            </span>
          )}
        </Link>
        <button onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-semibold transition-all hover:bg-white/5"
          style={{ color: '#6b8fa8' }}
        >
          <LogOut size={15} style={{ color: '#4a7a9b' }} />
          <span>Sair</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#050a0f' }}>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-56 flex-shrink-0" style={{
        background: '#060d14',
        borderRight: '1px solid #0a1825',
      }}>
        <SidebarContent />
      </aside>

      {/* Mobile sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0" style={{ background: 'rgba(0,0,0,0.75)' }} onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 flex flex-col w-64 h-full" style={{ background: '#060d14', borderRight: '1px solid #0a1825' }}>
            <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid #0a1825' }}>
              <span className="text-sm font-black text-white">Menu</span>
              <button onClick={() => setSidebarOpen(false)} style={{ color: '#2a4055' }}><X size={18} /></button>
            </div>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile header */}
        <div className="lg:hidden flex items-center gap-3 px-4 py-3" style={{ background: '#060d14', borderBottom: '1px solid #0a1825' }}>
          <button onClick={() => setSidebarOpen(true)} style={{ color: '#2a4055' }}><Menu size={20} /></button>
          <span className="text-sm font-black text-white">{club?.short_name ?? 'Football Manager'}</span>
        </div>

        <main className="flex-1 overflow-y-auto p-4 lg:p-6" style={{ background: '#050a0f' }}>
          {children}
        </main>
      </div>
    </div>
  )
}
