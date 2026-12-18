import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './authContext'

/** Rotas filhas só aparecem para quem está logado. */
export function RequireAuth() {
  const { session, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div role="status" className="flex min-h-screen items-center justify-center text-slate-500">
        Carregando…
      </div>
    )
  }

  if (session === null) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
