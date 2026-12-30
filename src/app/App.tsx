import {
  Bell,
  CalendarDays,
  Camera,
  FileText,
  FolderUp,
  House,
  LogOut,
  Megaphone,
  ScrollText,
  ShieldCheck,
  UserRound,
  Users,
} from 'lucide-react'
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router'
import { SideNav } from '../ui'
import { ConfirmEmail } from './access/ConfirmEmail'
import { Enter } from './access/Enter'
import { Forgot, Reset } from './access/Forgot'
import { Invitation } from './access/Invitation'
import { api } from './api'
import css from './App.module.css'
import { Audit } from './audit/Audit'
import { Calendar } from './calendar/Calendar'
import { Plan } from './calendar/Plan'
import { CampaignForm } from './campaigns/CampaignForm'
import { CampaignPage } from './campaigns/CampaignPage'
import { Campaigns } from './campaigns/Campaigns'
import { Home } from './home/Home'
import { useTitle } from './hooks'
import { ImportPage } from './imports/ImportPage'
import { Imports } from './imports/Imports'
import { Instagram } from './instagram/Instagram'
import { Notices } from './notices/Notices'
import { PostPage } from './posts/PostPage'
import { Posts } from './posts/Posts'
import { Profile } from './profile/Profile'
import { PulseProvider, usePulse } from './pulse'
import { Queue } from './review/Queue'
import { Review } from './review/Review'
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
        <Route index element={<Home />} />
        <Route path="/calendario" element={<Calendar />} />
        <Route path="/calendario/plan" element={<Plan />} />
        <Route path="/publicaciones" element={<Posts />} />
        <Route path="/publicaciones/:id" element={<PostPage />} />
        <Route path="/aprobaciones" element={<Queue />} />
        <Route path="/aprobaciones/:id" element={<Review />} />
        <Route path="/campanas" element={<Campaigns />} />
        <Route path="/campanas/nueva" element={<CampaignForm />} />
        <Route path="/campanas/:id" element={<CampaignPage />} />
        <Route path="/campanas/:id/editar" element={<CampaignForm />} />
        <Route path="/carga" element={<Imports />} />
        <Route path="/carga/:id" element={<ImportPage />} />
        <Route path="/avisos" element={<Notices />} />
        <Route path="/instagram" element={<Instagram />} />
        <Route path="/auditoria" element={<Audit />} />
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
  if (status?.step !== 'ready') return <Navigate to="/entrar" replace state={{ from: location.pathname + location.search }} />
  return (
    <PulseProvider>
      <div className={css.shell}>
        <Navigation />
        <main className={css.main}>
          <Outlet />
        </main>
      </div>
    </PulseProvider>
  )
}

function Navigation() {
  const { setStatus, refresh } = useSession()
  const person = usePerson()
  const navigate = useNavigate()
  const { unread, review, stopped, connected } = usePulse()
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
      sections={[
        {
          title: 'General',
          items: [
            { to: '/', label: 'Inicio', icon: House },
            { to: '/calendario', label: 'Calendario', icon: CalendarDays },
            { to: '/aprobaciones', label: 'Aprobaciones', icon: ShieldCheck, count: review },
          ],
        },
        {
          title: 'Contenido',
          items: [
            { to: '/publicaciones', label: 'Publicaciones', icon: FileText },
            { to: '/campanas', label: 'Campañas', icon: Megaphone },
            { to: '/carga', label: 'Carga masiva', icon: FolderUp },
          ],
        },
        {
          title: 'Administración',
          items: [
            {
              to: '/instagram',
              label: 'Instagram',
              icon: Camera,
              alert: stopped ? 'Publicaciones detenidas' : connected ? undefined : 'Sin conectar',
            },
            { to: '/equipo', label: 'Equipo', icon: Users },
            { to: '/auditoria', label: 'Auditoría', icon: ScrollText },
          ],
        },
      ]}
      shortcut={{ to: '/avisos', label: 'Avisos', icon: Bell, count: unread }}
      person={person}
      personMenu={[
        { label: 'Mi perfil', icon: UserRound, onSelect: () => void navigate('/perfil') },
        { label: 'Cerrar sesión', icon: LogOut, onSelect: () => void leave(), danger: true },
      ]}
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
