'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'

export default function LandingPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [isLogin, setIsLogin] = useState(true)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        router.push('/dashboard')
      } else {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { data: { name }, emailRedirectTo: `${window.location.origin}/auth/callback` }
        })
        if (error) throw error
        toast.success('Conta criada! Verifique seu email para confirmar.')
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro de autenticação')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--bg)' }}>
      {/* Left side: Pitch visual */}
      <div className="hidden lg:flex flex-1 relative overflow-hidden items-center justify-center">
        <div className="absolute inset-0 pitch-bg opacity-30" />
        <div className="absolute inset-0" style={{
          background: 'radial-gradient(ellipse at center, rgba(34,197,94,0.08) 0%, transparent 70%)'
        }} />

        {/* Pitch SVG */}
        <svg viewBox="0 0 400 600" className="w-full max-w-md opacity-20 relative z-10" style={{ filter: 'drop-shadow(0 0 32px rgba(34,197,94,0.3))' }}>
          <rect x="20" y="20" width="360" height="560" fill="none" stroke="#22c55e" strokeWidth="2" rx="4"/>
          <line x1="20" y1="300" x2="380" y2="300" stroke="#22c55e" strokeWidth="1.5"/>
          <circle cx="200" cy="300" r="50" fill="none" stroke="#22c55e" strokeWidth="1.5"/>
          <circle cx="200" cy="300" r="4" fill="#22c55e"/>
          <rect x="130" y="20" width="140" height="60" fill="none" stroke="#22c55e" strokeWidth="1.5"/>
          <rect x="155" y="20" width="90" height="30" fill="none" stroke="#22c55e" strokeWidth="1.5"/>
          <rect x="130" y="520" width="140" height="60" fill="none" stroke="#22c55e" strokeWidth="1.5"/>
          <rect x="155" y="550" width="90" height="30" fill="none" stroke="#22c55e" strokeWidth="1.5"/>
          <circle cx="200" cy="130" r="30" fill="none" stroke="#22c55e" strokeWidth="1" strokeDasharray="4"/>
          <circle cx="200" cy="470" r="30" fill="none" stroke="#22c55e" strokeWidth="1" strokeDasharray="4"/>
        </svg>

        <div className="absolute bottom-16 left-16 right-16 text-center relative z-10">
          <div className="text-5xl font-black tracking-tight mb-3" style={{ color: '#22c55e', textShadow: '0 0 32px rgba(34,197,94,0.5)' }}>
            Football Manager
          </div>
          <div className="text-xl text-slate-400 font-medium">
            Seja o treinador que o futebol merece
          </div>
          <div className="mt-6 flex items-center justify-center gap-6 text-sm text-slate-500">
            <span>⚽ 100+ Clubes</span>
            <span>🏆 Todas as Ligas</span>
            <span>📰 Imprensa Live</span>
          </div>
        </div>
      </div>

      {/* Right side: Auth */}
      <div className="flex-1 lg:max-w-md flex flex-col items-center justify-center p-8">
        <div className="w-full max-w-sm">
          {/* Logo */}
          <div className="text-center mb-10">
            <div className="text-4xl mb-2">⚽</div>
            <h1 className="text-2xl font-bold text-white">Football Manager Pro</h1>
            <p className="text-slate-400 text-sm mt-1">Gerencie seu clube ao topo</p>
          </div>

          {/* Tabs */}
          <div className="flex rounded-xl overflow-hidden border mb-6" style={{ borderColor: '#243447', background: '#0f1923' }}>
            {['Entrar', 'Criar Conta'].map((tab, i) => (
              <button
                key={tab}
                onClick={() => setIsLogin(i === 0)}
                className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
                  isLogin === (i === 0)
                    ? 'text-white'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
                style={isLogin === (i === 0) ? { background: '#162032' } : {}}
              >
                {tab}
              </button>
            ))}
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            {!isLogin && (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Seu nome</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Nome do treinador"
                  required={!isLogin}
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm text-white placeholder-slate-600 outline-none focus:ring-1"
                  style={{
                    background: '#162032',
                    border: '1px solid #243447',
                    focusRingColor: '#22c55e'
                  }}
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="treinador@futebol.com"
                required
                className="w-full px-3.5 py-2.5 rounded-lg text-sm text-white placeholder-slate-600 outline-none"
                style={{ background: '#162032', border: '1px solid #243447' }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Senha</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                className="w-full px-3.5 py-2.5 rounded-lg text-sm text-white placeholder-slate-600 outline-none"
                style={{ background: '#162032', border: '1px solid #243447' }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg font-semibold text-sm transition-all disabled:opacity-50 mt-2"
              style={{ background: '#22c55e', color: '#000' }}
            >
              {loading ? 'Carregando...' : isLogin ? 'Entrar' : 'Criar Conta'}
            </button>
          </form>

          <p className="text-center text-xs text-slate-600 mt-6">
            Ao entrar, você concorda com os termos de uso
          </p>
        </div>
      </div>
    </div>
  )
}
