import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import css from './Access.module.css'

type Way = 'forward' | 'back'

let arrive: (() => void) | undefined
let running: ViewTransition | undefined

/** `AccessPage` avisa de que la pantalla nueva ya está puesta. */
export const arrived = () => arrive?.()

/**
 * Cambia de pantalla dentro de la misma tarjeta: el contenido se desliza hacia donde se va y la tarjeta
 * toma su nueva altura. Si el navegador no puede o se pidió menos movimiento, el cambio es inmediato.
 */
export function pass(way: Way, change: () => void) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return change()
  const root = document.documentElement
  root.dataset.way = way
  const transition = document.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        arrive = resolve
        // Si la pantalla no llega a avisar, no se deja a nadie esperando.
        setTimeout(resolve, 300)
        change()
      }),
  )
  running = transition
  const finish = () => {
    if (running === transition) delete root.dataset.way
  }
  // Otro cambio rápido interrumpe la animación; el cambio de pantalla se hace igual.
  transition.ready.catch(() => {})
  transition.finished.then(finish, finish)
}

/** Enlace entre pantallas de la entrada. */
export function PassLink({
  to,
  way,
  state,
  className,
  children,
}: {
  to: string
  way: Way
  state?: unknown
  className?: string
  children: ReactNode
}) {
  const navigate = useNavigate()
  return (
    <Link
      to={to}
      state={state}
      className={className}
      onClick={(event) => {
        // Abrir en otra pestaña sigue funcionando como siempre.
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        pass(way, () => void navigate(to, { state }))
      }}
    >
      {children}
    </Link>
  )
}

export const BackToEnter = ({ state }: { state?: unknown }) => (
  <PassLink to="/entrar" way="back" state={state} className={css.back}>
    <span>
      <ArrowLeft size={15} aria-hidden />
    </span>
    Volver a iniciar sesión
  </PassLink>
)
