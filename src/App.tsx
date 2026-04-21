import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { supabase } from './lib/supabase'
import { negocioService } from './services/negocioService'
import type { User } from '@supabase/supabase-js'
import Auth from './pages/Auth'
import Onboarding from './pages/Onboarding'
import Dashboard from './pages/Dashboard'
import MenuPublico from './pages/MenuPublico'
import { Zap } from 'lucide-react'

// ─── Pantalla de carga global ──────────────────────────────────────────────────
function LoadingScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-50 gap-4">
      <div className="w-14 h-14 bg-brand-500 rounded-2xl flex items-center justify-center shadow-lg shadow-brand-500/30 animate-pulse">
        <Zap className="text-white" size={28} strokeWidth={2.5} />
      </div>
      <p className="text-zinc-400 text-sm font-medium">Cargando MenuSnap AI...</p>
    </div>
  )
}

// ─── Ruta protegida ────────────────────────────────────────────────────────────
interface ProtectedRouteProps {
  user: User | null
  children: React.ReactNode
}

function ProtectedRouteWrapper({ user, children }: ProtectedRouteProps) {
  const [verificando, setVerificando] = useState(true)
  const [tieneNegocio, setTieneNegocio] = useState<boolean | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!user) {
      setVerificando(false)
      return
    }
    negocioService.obtenerPorUserId(user.id).then((neg) => {
      setTieneNegocio(!!neg)
      setVerificando(false)
    })
  }, [user])

  if (!user) return <Navigate to="/auth" replace />
  if (verificando) return <LoadingScreen />

  // Si el usuario está autenticado pero no tiene negocio, redirigir a onboarding
  // excepto si ya está en la ruta de onboarding
  if (tieneNegocio === false && window.location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />
  }

  return <>{children}</>
}

// ─── App root ──────────────────────────────────────────────────────────────────
function AppRouter() {
  const [user, setUser] = useState<User | null>(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    // Obtener sesión inicial
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
      setCargando(false)
    })

    // Escuchar cambios de auth
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (cargando) return <LoadingScreen />

  return (
    <Routes>
      {/* Raíz: redirige según estado de auth */}
      <Route
        path="/"
        element={
          user ? <Navigate to="/dashboard" replace /> : <Navigate to="/auth" replace />
        }
      />

      {/* Auth pública */}
      <Route
        path="/auth"
        element={user ? <Navigate to="/dashboard" replace /> : <Auth />}
      />

      {/* Onboarding — protegido */}
      <Route
        path="/onboarding"
        element={
          <ProtectedRouteWrapper user={user}>
            <Onboarding />
          </ProtectedRouteWrapper>
        }
      />

      {/* Dashboard — protegido */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRouteWrapper user={user}>
            <Dashboard />
          </ProtectedRouteWrapper>
        }
      />

      {/* Menú público — acceso libre */}
      <Route path="/menu/:slug" element={<MenuPublico />} />

      {/* 404 */}
      <Route
        path="*"
        element={
          <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-zinc-50 text-center p-6">
            <div className="w-16 h-16 bg-zinc-100 rounded-2xl flex items-center justify-center text-3xl">
              🍽️
            </div>
            <h1 className="font-display text-2xl font-bold text-zinc-800">Página no encontrada</h1>
            <p className="text-zinc-500 text-sm">Esta ruta no existe.</p>
            <a href="/" className="btn-primary bg-brand-500 mt-2">Volver al inicio</a>
          </div>
        }
      />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRouter />
    </BrowserRouter>
  )
}
