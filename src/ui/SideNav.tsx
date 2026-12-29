import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import css from './SideNav.module.css'

export type NavItem = { to: string; label: string; icon: LucideIcon }

/** Menú de la app. En pantallas pequeñas pasa a una barra arriba. */
export function SideNav({ items, footer }: { items: NavItem[]; footer: ReactNode }) {
  return (
    <nav className={css.nav} aria-label="Principal">
      <div className={css.brand}>
        <img src="/mindware.png" alt="" width={30} height={30} />
        <strong>Mindware App</strong>
      </div>
      <ul className={css.items}>
        {items.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink to={to}>
              <Icon size={17} aria-hidden />
              {label}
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
