import { LogOut, Users } from 'lucide-react'
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router'
import { Avatar, IconButton, NavPerson, SideNav } from '../ui'
import { ConfirmEmail } from './access/ConfirmEmail'
import { Enter } from './access/Enter'
import { Forgot, Reset } from './access/Forgot'
import { Invitation } from './access/Invitation'
import { api } from './api'
import css from './App.module.css'
import { useTitle } from './hooks'
import { Profile } from './profile/Profile'
import { SessionProvider, usePerson, useSession } from './session'
import { SystemStatus } from './SystemStatus'
import { Team } from './team/Team'

export const App = () => (
  <BrowserRouter>
    <SessionProvider>
      <Screens />
    </SessionProvider>
  </BrowserRouter>
)

function Screens() {
  const { status, refresh } = useSession()
  if (status === undefined) return null
  if (status === null) return <SystemStatus onRecover={refresh} />
  return (
    <Routes>
      <Route path="/entrar" element={<Enter />} />
      <Route path="/recuperar" element={<Forgot />} />
      <Route path="/restablecer" element={<Reset />} />
      <Route path="/invitacion" element={<Invitation />} />
      <Route path="/confirmar-correo" element={<ConfirmEmail />} />
      <Route path="/estado" element={<SystemStatus />} />
      <Route element={<Private />}>
        {/* Hasta que exista Inicio. */}
        <Route index element={<Navigate to="/equipo" replace />} />
        <Route path="/equipo" element={<Team />} />
        <Route path="/perfil" element={<Profile />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

/** Sin sesión completa lleva a la entrada, que después devuelve a esta página. */
function Private() {
  const { status } = useSession()
  const location = useLocation()
  if (status?.step !== 'ready') return <Navigate to="/entrar" replace state={{ from: location.pathname }} />
  return (
    <div className={css.shell}>
      <Navigation />
      <main className={css.main}>
        <Outlet />
      </main>
    </div>
  )
}

function Navigation() {
  const { setStatus, refresh } = useSession()
  const person = usePerson()
  const leave = async () => {
    try {
      await api('DELETE', '/session')
      setStatus({ step: 'password' })
    } catch {
      // Sin respuesta no se sabe si se cerró: se comprueba.
      await refresh()
    }
  }
  return (
    <SideNav
      items={[{ to: '/equipo', label: 'Equipo', icon: Users }]}
      footer={
        <>
          <NavPerson to="/perfil" name={person.name} avatar={<Avatar name={person.name} photo={person.photo} />} />
          <IconButton icon={LogOut} label="Cerrar sesión" onClick={leave} />
        </>
      }
    />
  )
}

function NotFound() {
  useTitle('Página no encontrada')
  return (
    <>
      <h1>Esta página no existe</h1>
      <p>
        <Link to="/">Ir al inicio</Link>
      </p>
    </>
  )
}
