import { ArrowLeftRight, LayoutDashboard, LogOut, Wallet } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../auth/authContext'
import { supabase } from '../lib/supabase'
import { Button } from './ui/Button'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transacoes', label: 'Transações', icon: ArrowLeftRight },
]

export function AppLayout() {
  const { session } = useAuth()

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 sm:gap-4">
          <span className="flex items-center gap-2 font-bold">
            <Wallet aria-hidden className="size-6 text-emerald-600" />
            Finanças
          </span>
          <nav aria-label="Principal" className="flex gap-1">
            {links.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-100'}`
                }
              >
                <Icon aria-hidden className="size-4" />
                <span className="max-sm:sr-only">{label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-sm text-slate-500 sm:inline">{session?.user.email}</span>
            <Button variant="ghost" onClick={() => void supabase.auth.signOut()}>
              <LogOut aria-hidden className="size-4" />
              <span className="max-sm:sr-only">Sair</span>
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
