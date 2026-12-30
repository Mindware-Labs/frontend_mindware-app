import { ChevronDown, Menu as Lines, TriangleAlert, X, type LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { Avatar } from './Avatar'
import { cx } from './cx'
import { Menu, type MenuItem } from './Menu'
import css from './SideNav.module.css'
import { Tooltip } from './Tooltip'
import { useNarrow } from './useNarrow'

export type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  /** Cosas que esperan ahí. Con cero no se muestra. */
  count?: number
  /** Problema en esa pantalla, dicho en pocas palabras. */
  alert?: string
}

export type NavSection = { title: string; items: NavItem[] }

type SideNavProps = {
  sections: NavSection[]
  /** Pantalla que va al pie, junto a la persona. */
  shortcut: NavItem
  person: { name: string; email: string; photo?: string | null }
  /** Lo que se abre al pulsar la persona. */
  personMenu: MenuItem[]
}

const FOLDED = 'mindware.menu-plegado'

// En navegación privada el almacenamiento puede fallar: el menú funciona igual, sin recordar.
const readFolded = () => {
  try {
    return localStorage.getItem(FOLDED) === '1'
  } catch {
    return false
  }
}

const saveFolded = (folded: boolean) => {
  try {
    localStorage.setItem(FOLDED, folded ? '1' : '0')
  } catch {
    // Ver `readFolded`.
  }
}

/** Menú de la app: fijo y plegable en escritorio; en pantallas pequeñas, un cajón que abre la barra de arriba. */
export function SideNav(props: SideNavProps) {
  const narrow = useNarrow()
  const [folded, setFolded] = useState(readFolded)
  if (narrow) return <Drawer {...props} />
  return (
    <Side
      {...props}
      folded={folded}
      toggle={
        <Round
          icon={Lines}
          label={folded ? 'Expandir el menú' : 'Contraer el menú'}
          expanded={!folded}
          onClick={() => {
            saveFolded(!folded)
            setFolded(!folded)
          }}
        />
      }
    />
  )
}

function Drawer(props: SideNavProps) {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const drawer = useRef<HTMLDialogElement>(null)
  const pending = [...props.sections.flatMap(({ items }) => items), props.shortcut].some(
    ({ count, alert }) => count || alert,
  )

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (open) drawer.current?.showModal()
    else drawer.current?.close()
  }, [open])

  return (
    <header className={css.bar}>
      <Round
        icon={Lines}
        label={pending ? 'Abrir el menú (hay pendientes)' : 'Abrir el menú'}
        expanded={open}
        pending={pending}
        onClick={() => setOpen(true)}
      />
      <Link to="/" className={css.mark}>
        <Logo />
      </Link>
      <dialog
        ref={drawer}
        className={css.drawer}
        aria-label="Menú"
        onClose={(event) => event.target === event.currentTarget && setOpen(false)}
        onPointerDown={(event) => event.target === event.currentTarget && setOpen(false)}
        // También al pulsar la pantalla en la que ya se está.
        onClick={(event) => (event.target as Element).closest('a') && setOpen(false)}
      >
        <Side {...props} toggle={<Round icon={X} label="Cerrar el menú" onClick={() => setOpen(false)} />} />
      </dialog>
    </header>
  )
}

function Side({
  sections,
  shortcut,
  person,
  personMenu,
  folded = false,
  toggle,
}: SideNavProps & { folded?: boolean; toggle: ReactNode }) {
  return (
    <div className={cx(css.side, folded && css.folded)}>
      <div className={css.head}>
        <Link to="/" className={css.logo}>
          <Logo />
        </Link>
        {toggle}
      </div>
      <nav className={css.nav} aria-label="Principal">
        <Sections sections={sections} folded={folded} />
      </nav>
      <div className={css.foot}>
        <Menu
          label={`Tu cuenta: ${person.name}`}
          items={personMenu}
          className={css.person}
          header={
            <div className={css.card}>
              <Avatar name={person.name} photo={person.photo} />
              <div>
                <strong>{person.name}</strong>
                <span>{person.email}</span>
              </div>
            </div>
          }
        >
          <Avatar name={person.name} photo={person.photo} />
          <span className={css.who}>
            <span>
              <strong>{person.name}</strong>
              <span>{person.email}</span>
            </span>
            <ChevronDown size={14} aria-hidden />
          </span>
        </Menu>
        <Tooltip text={shortcut.label} side={folded ? 'right' : 'top'}>
          <NavLink to={shortcut.to} className={css.shortcut}>
            <shortcut.icon size={18} aria-hidden />
            <span className="sr-only">{shortcut.label}</span>
            <Count value={shortcut.count} />
          </NavLink>
        </Tooltip>
      </div>
    </div>
  )
}

function Sections({ sections, folded }: { sections: NavSection[]; folded: boolean }) {
  const { pathname } = useLocation()
  const list = useRef<HTMLDivElement>(null)
  const pill = useRef<HTMLSpanElement>(null)

  // Un solo marcador que viaja hasta la opción elegida. Si no se veía, aparece ya en su sitio.
  const place = useCallback(() => {
    const node = pill.current!
    const current = list.current!.querySelector<HTMLElement>('[aria-current]')
    // Con el cajón cerrado no hay medidas.
    if (!current?.offsetHeight) {
      delete node.dataset.on
      return
    }
    if (node.dataset.on === undefined) node.style.transition = 'none'
    node.style.translate = `0 ${current.offsetTop}px`
    node.getBoundingClientRect()
    node.style.transition = ''
    node.dataset.on = ''
  }, [])

  useLayoutEffect(place, [pathname, place])
  useEffect(() => {
    const observer = new ResizeObserver(place)
    observer.observe(list.current!)
    return () => observer.disconnect()
  }, [place])

  return (
    <div ref={list} className={css.sections}>
      <span ref={pill} className={css.pill} aria-hidden />
      {sections.map(({ title, items }) => (
        <section key={title} aria-label={title}>
          <p aria-hidden>
            <span>{title}</span>
          </p>
          <ul>
            {items.map(({ to, label, icon: Icon, count, alert }) => (
              <li key={to}>
                <Tooltip text={alert ? `${label}: ${alert.toLowerCase()}` : label} side="right" off={!folded}>
                  <NavLink to={to} end={to === '/'}>
                    <Icon size={16} aria-hidden />
                    <span className={css.label}>{label}</span>
                    <Count value={count} />
                    {alert && (
                      <span className={css.alert} title={folded ? undefined : alert}>
                        <TriangleAlert size={14} aria-hidden />
                        <span className="sr-only">{alert}</span>
                      </span>
                    )}
                  </NavLink>
                </Tooltip>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

/** Entero o, si su caja se estrecha, solo el cerebro, que ocupa el primer cuarto. */
const Logo = () => <img src="/mindware-labs.webp" alt="Mindware Labs, ir al inicio" width={640} height={164} />

function Count({ value }: { value?: number }) {
  if (!value) return null
  return (
    <span className={css.count}>
      {value > 99 ? '99+' : value}
      <span className="sr-only"> pendientes</span>
    </span>
  )
}

/** Botón sin caja: el fondo redondo aparece al señalarlo. */
function Round({
  icon: Icon,
  label,
  expanded,
  pending = false,
  onClick,
}: {
  icon: LucideIcon
  label: string
  expanded?: boolean
  pending?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={css.round}
      aria-label={label}
      aria-expanded={expanded}
      title={label}
      onClick={onClick}
    >
      <Icon size={20} strokeWidth={1.9} aria-hidden />
      {pending && <span aria-hidden />}
    </button>
  )
}
