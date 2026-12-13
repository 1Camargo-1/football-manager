import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: 'Football Manager Pro',
  description: 'Jogo de gerenciamento de futebol profissional',
  icons: { icon: '/favicon.ico' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={inter.variable}>
      <body>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#162032',
              color: '#f1f5f9',
              border: '1px solid #243447',
              borderRadius: '8px',
            },
            success: { iconTheme: { primary: '#22c55e', secondary: '#162032' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#162032' } },
          }}
        />
      </body>
    </html>
  )
}
