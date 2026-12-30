import { useEffect, useRef, useState } from 'react'
import { matchPath, useLocation, useNavigate, type Location } from 'react-router'
import { LoadCalendar } from './calendar/LoadCalendar'
import { Plan } from './calendar/Plan'
import { CampaignForm } from './campaigns/CampaignForm'
import { refreshScreens } from './hooks'
import { PostEditor } from './posts/PostEditor'

/** Direcciones que se abren en un modal, sobre la pantalla en la que se estaba. */
const paths = [
  '/publicaciones/nueva',
  '/publicaciones/:id/editar',
  '/campanas/nueva',
  '/campanas/:id/editar',
  '/calendario/plan',
  '/calendario/cargar',
]
/** Pantallas sin menú: nunca quedan detrás de un formulario. */
const outside = /^\/(entrar|recuperar|restablecer|invitacion|confirmar-correo|estado)(\/|$)/

const isForm = ({ pathname }: Location) => paths.some((path) => matchPath(path, pathname))
/** Marca la pantalla que se pone detrás cuando se llega directo al formulario, por un enlace. */
const DIRECT = 'directo'

/** La dirección real y la de la pantalla que se ve detrás; son la misma si no hay un formulario abierto. */
export function useScreen() {
  const at = useLocation()
  const last = useRef<Location>(undefined)
  const form = isForm(at)
  if (form) {
    last.current ??= { ...at, pathname: at.pathname.replace(/\/[^/]+$/, ''), search: '', hash: '', state: null, key: DIRECT }
  }
  useEffect(() => {
    if (!form) last.current = outside.test(at.pathname) ? undefined : at
  }, [at, form])
  return { at, screen: form ? last.current! : at }
}

const LEAVE = 300

/** El formulario que pide la dirección. */
export function FormWindow({ at }: { at: Location }) {
  const behind = useLocation()
  const navigate = useNavigate()
  const form = isForm(at)
  // Se conserva un momento después de cerrarse para que se vea la salida.
  const [shown, setShown] = useState<Location>()
  const leaving = useRef(false)

  useEffect(() => {
    leaving.current = false
    if (form) return setShown(at)
    if (!shown) return
    refreshScreens()
    const timer = setTimeout(() => setShown(undefined), LEAVE)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, form])

  const current = form ? at : shown
  if (!current) return null

  const close = () => {
    // Volver atrás tarda un instante: un segundo clic retrocedería dos veces.
    if (leaving.current) return
    leaving.current = true
    void (behind.key === DIRECT ? navigate(behind.pathname, { replace: true }) : navigate(-1))
  }
  const window = { open: form, onClose: close }
  const { pathname, search } = current
  const query = new URLSearchParams(search)
  const idIn = (path: string) => matchPath(path, pathname)?.params.id

  if (pathname === '/calendario/plan') return <Plan key={current.key} {...window} />
  if (pathname === '/calendario/cargar') return <LoadCalendar key={current.key} {...window} />
  if (pathname.startsWith('/campanas')) {
    return <CampaignForm key={current.key} id={idIn('/campanas/:id/editar')} from={query.get('desde') ?? undefined} {...window} />
  }
  return <PostEditor key={current.key} id={idIn('/publicaciones/:id/editar')} query={query} {...window} />
}
