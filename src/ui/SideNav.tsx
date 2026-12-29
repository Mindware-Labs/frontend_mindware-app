import { TriangleAlert, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router'
import css from './SideNav.module.css'

export type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  /** Cosas que esperan ahí. Con cero no se muestra. */
  count?: number
  /** Problema en esa pantalla, dicho en pocas palabras. */
  alert?: string
}

/** Menú de la app. En pantallas pequeñas pasa a una barra arriba. */
export function SideNav({ items, footer }: { items: NavItem[]; footer: ReactNode }) {
  const list = useRef<HTMLUListElement>(null)
  const { pathname } = useLocation()
  // En el teléfono la barra se desplaza: la pantalla actual siempre queda a la vista.
  useEffect(() => {
    const current = list.current?.querySelector<HTMLElement>('[aria-current]')
    if (current) list.current!.scrollLeft = current.offsetLeft - (list.current!.clientWidth - current.offsetWidth) / 2
  }, [pathname])
  return (
    <nav className={css.nav} aria-label="Principal">
      <div className={css.brand}>
        <img src="/mindware.png" alt="" width={30} height={30} />
        <strong>Mindware App</strong>
      </div>
      <ul ref={list} className={css.items}>
        {items.map(({ to, label, icon: Icon, count, alert }) => (
          <li key={to}>
            <NavLink to={to} end={to === '/'}>
              <Icon size={17} aria-hidden />
              {label}
              {!!count && (
                <span className={css.count}>
                  {count > 99 ? '99+' : count}
                  <span className="sr-only"> pendientes</span>
                </span>
              )}
              {alert && (
                <span className={css.alert} title={alert}>
                  <TriangleAlert size={15} aria-hidden />
                  <span className="sr-only">{alert}</span>
                </span>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className={css.footer}>{footer}</div>
    </nav>
  )
}

/** Quién está dentro. Lleva a su perfil. */
export function NavPerson({ to, name, avatar }: { to: string; name: string; avatar: ReactNode }) {
  return (
    <NavLink to={to} className={css.person} title="Mi perfil">
      {avatar}
      <span>{name}</span>
    </NavLink>
  )
}
