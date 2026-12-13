'use client'
export const instant = false
import { useState, useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useGameStore } from '@/lib/store'
import {
  Home, Users, Sliders, Calendar, ArrowLeftRight,
  Newspaper, Trophy, MessageSquare, DollarSign,
  Bell, LogOut, Menu, X, ChevronRight, Settings
} from 'lucide-react'

const NAV_ITEMS = [
  { href: '/dashboard', icon: Home, label: 'Dashboard', section: 'main' },
  { href: '/squad', icon: Users, label: 'Elenco', section: 'main' },
  { href: '/tactics', icon: Sliders, label: 'Táticas', section: 'main' },
  { href: '/calendar', icon: Calendar, label: 'Calendário', section: 'main' },
  { href: '/match', icon: Trophy, label: 'Partidas', section: 'main' },
  { href: '/transfers', icon: ArrowLeftRight, label: 'Transferências', section: 'club' },
  { href: '/finances', icon: DollarSign, label: 'Finanças', section: 'club' },
  { href: '/competitions', icon: Trophy, label: 'Competições', section: 'global' },
  { href: '/news', icon: Newspaper, label: 'Notícias', section: 'global' },
  { href: '/inbox', icon: MessageSquare, label: 'Caixa de entrada', section: 'global' },
  { href: '/press', icon: MessageSquare, label: 'Imprensa', section: 'global' },
]

function NavItem({ href, icon: Icon, label, active }: { href: string; icon: React.ComponentType<{ size?: number; className?: string }>; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
        active
          ? 'text-white'
          : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
      }`}
      style={active ? { background: 'rgba(34,197,94,0.12)', color: '#22c55e' } : {}}
    >
      <Icon size={16} />
      <span>{label}</span>
      {active && <ChevronRight size={12} className="ml-auto opacity-50" />}
    </Link>
  )
}

export default function GameLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const { club, manager, notifications, unreadCount } = useGameStore()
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
      <div className="p-4 border-b" style={{ borderColor: '#1c2b3a' }}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
            style={{ background: '#162032', border: '1px solid #243447' }}>
            {club?.logo_emoji ?? '⚽'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-white truncate">{club?.name ?? 'Carregando...'}</div>
            <div className="text-xs text-slate-500">{manager?.name ?? ''}</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-4">
        {sections.map(section => {
          const items = NAV_ITEMS.filter(i => i.section === section.key)
          return (
            <div key={section.key}>
              <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider px-3 mb-1.5">
                {section.label}
              </div>
              <div className="space-y-0.5">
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

      {/* Bottom */}
      <div className="p-3 border-t space-y-1" style={{ borderColor: '#1c2b3a' }}>
        <Link href="/inbox" className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-all">
          <Bell size={16} />
          <span>Notificações</span>
          {unreadCount > 0 && (
            <span className="ml-auto text-xs px-1.5 py-0.5 rounded-full font-bold" style={{ background: '#22c55e', color: '#000' }}>
              {unreadCount}
            </span>
          )}
        </Link>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
        >
          <LogOut size={16} />
          <span>Sair</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#080c14' }}>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-56 flex-shrink-0 border-r" style={{ background: '#0f1923', borderColor: '#1c2b3a' }}>
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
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

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile header */}
        <div className="lg:hidden flex items-center gap-3 px-4 py-3 border-b" style={{ background: '#0f1923', borderColor: '#1c2b3a' }}>
          <button onClick={() => setSidebarOpen(true)} className="text-slate-400 hover:text-white">
            <Menu size={20} />
          </button>
          <span className="text-sm font-bold text-white">{club?.short_name ?? 'Football Manager'}</span>
        </div>

        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
