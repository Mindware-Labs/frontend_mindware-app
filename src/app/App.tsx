import {
  BookOpen,
  CalendarDays,
  Camera,
  FileText,
  FolderUp,
  House,
  LogOut,
  Megaphone,
  ScrollText,
  SearchX,
  ShieldCheck,
  UserRound,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { BrowserRouter, type Location, Navigate, Outlet, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router'
import { ButtonLink, EmptyState, SideNav } from '../ui'
import { ConfirmEmail } from './access/ConfirmEmail'
import { Enter } from './access/Enter'
import { Forgot, Reset } from './access/Forgot'
import { api } from './api'
import css from './App.module.css'
import { Audit } from './audit/Audit'
import { Calendar } from './calendar/Calendar'
import { CampaignPage } from './campaigns/CampaignPage'
import { Campaigns } from './campaigns/Campaigns'
import { useEntrance } from './entrance'
import { FormWindow, isForm, useScreen } from './FormWindow'
import { Home } from './home/Home'
import { ImportPage } from './imports/ImportPage'
import { Imports } from './imports/Imports'
import { Instagram } from './instagram/Instagram'
import { PageHeader } from './PageHeader'
import { NoticesPanel } from './notices/NoticesPanel'
import { photoUrl } from './server'
import { PostPage } from './posts/PostPage'
import { Posts } from './posts/Posts'
import { Profile } from './profile/Profile'
import { PulseProvider, usePulse } from './pulse'
import { Queue } from './review/Queue'
import { Review } from './review/Review'
import { SessionProvider, usePerson, useSession } from './session'
import { SystemStatus } from './SystemStatus'
import { Team } from './team/Team'
import { Welcome } from './welcome/Welcome'

export const App = () => (
  <BrowserRouter>
    <SessionProvider>
      <Screens />
    </SessionProvider>
  </BrowserRouter>
)

function Screens() {
  const { status, refresh } = useSession()
  const { at, screen } = useScreen()
  // Dentro de `Routes` con `location`, el enrutador responde siempre POP: se pregunta aquí.
  const type = useNavigationType()
  if (status === undefined) return null
  if (status === null) return <SystemStatus onRecover={refresh} />
  return (
    <Routes location={screen}>
      <Route path="/entrar" element={<Enter />} />
      <Route path="/recuperar" element={<Forgot />} />
      <Route path="/restablecer" element={<Reset />} />
      <Route path="/confirmar-correo" element={<ConfirmEmail />} />
      <Route path="/estado" element={<SystemStatus />} />
      <Route element={<Private at={at} type={type} />}>
        <Route index element={<Home />} />
        <Route path="/calendario" element={<Calendar />} />
        <Route path="/publicaciones" element={<Posts />} />
        <Route path="/publicaciones/:id" element={<PostPage />} />
        <Route path="/aprobaciones" element={<Queue />} />
        <Route path="/aprobaciones/:id" element={<Review />} />
        <Route path="/campanas" element={<Campaigns />} />
        <Route path="/campanas/:id" element={<CampaignPage />} />
        <Route path="/carga" element={<Imports />} />
        <Route path="/carga/:id" element={<ImportPage />} />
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
function Private({ at, type }: { at: Location; type: ReturnType<typeof useNavigationType> }) {
  const { status } = useSession()
  if (status?.step !== 'ready') return <Navigate to="/entrar" replace state={{ from: at.pathname + at.search }} />
  return (
    <PulseProvider>
      <div className={css.shell}>
        <Navigation covered={isForm(at)} />
        <Main type={type} />
      </div>
      <FormWindow at={at} />
    </PulseProvider>
  )
}

function Main({ type }: { type: ReturnType<typeof useNavigationType> }) {
  const main = useEntrance(useLocation().pathname, type)
  return (
    <main ref={main} className={css.main}>
      <Outlet />
    </main>
  )
}

/** Lo que espera la bienvenida para salir. */
const WELCOME = 1400

/** `covered`: hay un formulario abierto encima; la bienvenida espera a que se cierre. */
function Navigation({ covered }: { covered: boolean }) {
  const { setStatus, refresh } = useSession()
  const person = usePerson()
  const navigate = useNavigate()
  const { known, unread, review, stopped, connected } = usePulse()
  const [guide, setGuide] = useState(false)
  const first = person.welcomed === false
  // La bienvenida no llega con la pantalla, sino cuando ya se vio.
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    if (!first || covered) return setSettled(false)
    const timer = setTimeout(() => setSettled(true), WELCOME)
    return () => clearTimeout(timer)
  }, [first, covered])
  const closeGuide = () => {
    setGuide(false)
    if (!first) return
    setStatus({ step: 'ready', person: { ...person, welcomed: true } })
    // Si no se pudo anotar, saldrá otra vez en la próxima visita.
    void api('POST', '/profile/welcome').catch(() => {})
  }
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
    <>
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
        bell={{ count: known ? unread : undefined, children: (panel) => <NoticesPanel {...panel} /> }}
        person={{ ...person, photo: photoUrl(person.photo) }}
        personMenu={[
          { label: 'Mi perfil', icon: UserRound, onSelect: () => void navigate('/perfil') },
          { label: 'Guía de la app', icon: BookOpen, onSelect: () => setGuide(true) },
          { label: 'Cerrar sesión', icon: LogOut, onSelect: () => void leave(), danger: true },
        ]}
      />
      <Welcome open={guide || (first && !covered && settled)} name={person.name} first={first} onClose={closeGuide} />
    </>
  )
}

function NotFound() {
  return (
    <>
      <PageHeader title="Página no encontrada" />
      <EmptyState card icon={SearchX} title="Esta página no existe" action={<ButtonLink to="/">Ir al inicio</ButtonLink>}>
        Puede que el enlace esté incompleto o que se haya eliminado.
      </EmptyState>
    </>
  )
}
