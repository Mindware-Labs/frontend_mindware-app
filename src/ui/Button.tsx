import type { LucideIcon } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router'
import css from './Button.module.css'
import { cx } from './cx'
import { leaveBy } from './leave'
import { Tooltip } from './Tooltip'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'xs' | 'sm' | 'md'

type Shared = Omit<ComponentProps<'button'>, 'children'> & {
  variant?: ButtonVariant
  size?: ButtonSize
  /** Muestra el giro y bloquea el clic sin quitar el foco. */
  loading?: boolean
  /** En un modal, recibe el foco al abrir. */
  'data-first-focus'?: boolean
}

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon: Icon,
  problem,
  children,
  className,
  onClick,
  type = 'button',
  ...rest
}: Shared & {
  icon?: LucideIcon
  /** Por qué no prosperó el envío, en pocas palabras. Ocupa el lugar del texto hasta que se corrige. */
  problem?: string
  children: ReactNode
}) {
  const told = problem !== undefined && !loading
  return (
    <button
      {...rest}
      type={type}
      className={cx(css.button, css[variant], css[size], told && css.told, className)}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      onClick={(event) => (loading ? event.preventDefault() : onClick?.(event))}
    >
      {loading ? <Spinner /> : !told && Icon && <Icon size={16} aria-hidden />}
      <span key={told ? problem : ''}>{told ? problem : children}</span>
    </button>
  )
}

/** Lleva a otra pantalla con aspecto de botón. Con `external` abre otra pestaña. */
export function ButtonLink({
  to,
  external = false,
  variant = 'secondary',
  size = 'md',
  icon: Icon,
  onClick,
  onLeave,
  children,
}: {
  to: string
  external?: boolean
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: LucideIcon
  /** Además de ir: cerrar el modal en el que está, por ejemplo. */
  onClick?: () => void
  /** En vez de ir al momento: la pantalla se despide y navega ella. */
  onLeave?: () => void
  children: ReactNode
}) {
  const className = cx(css.button, css.link, css[variant], css[size])
  const content = (
    <>
      {Icon && <Icon size={16} aria-hidden />}
      <span>{children}</span>
    </>
  )
  return external ? (
    <a href={to} target="_blank" rel="noreferrer" className={className}>
      {content}
    </a>
  ) : (
    <Link to={to} className={className} onClick={onLeave ? leaveBy(onLeave) : onClick}>
      {content}
    </Link>
  )
}

/** Botón de solo icono. La etiqueta es obligatoria y aparece como ayuda. */
export function IconButton({
  variant = 'ghost',
  size = 'md',
  loading = false,
  icon: Icon,
  label,
  className,
  onClick,
  type = 'button',
  ...rest
}: Shared & { icon: LucideIcon; label: string }) {
  return (
    <Tooltip text={label}>
      <button
        {...rest}
        type={type}
        aria-label={label}
        aria-busy={loading || undefined}
        aria-disabled={loading || undefined}
        className={cx(css.button, css.square, css[variant], css[size], className)}
        onClick={(event) => (loading ? event.preventDefault() : onClick?.(event))}
      >
        {loading ? <Spinner /> : <Icon size={16} aria-hidden />}
      </button>
    </Tooltip>
  )
}

export function Spinner() {
  return <span className={css.spinner} aria-hidden />
}
