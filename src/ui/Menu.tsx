import { ChevronDown, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Button, IconButton, type ButtonSize } from './Button'
import { cx } from './cx'
import css from './Menu.module.css'

export type MenuItem = {
  label: string
  icon: LucideIcon
  onSelect: () => void
  /** Acción destructiva: va al final y separada. */
  danger?: boolean
  disabled?: boolean
}

export function Menu({
  label,
  icon,
  text,
  items,
  size,
  header,
  className,
  children,
}: {
  label: string
  items: MenuItem[]
  size?: ButtonSize
  /** Va sobre las opciones, por ejemplo quién es la persona. */
  header?: ReactNode
} & (
  /** Con `text`, el botón lleva escrita su etiqueta; sin él, es solo el icono. */
  | { icon: LucideIcon; text?: boolean; className?: undefined; children?: undefined }
  /** Botón con contenido propio en lugar de un icono. */
  | { icon?: undefined; text?: undefined; className: string; children: ReactNode }
)) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  const options = () => [
    ...(list.current?.querySelectorAll<HTMLButtonElement>('[role=menuitem]:not(:disabled)') ?? []),
  ]

  // La lista flota sobre todo lo demás: si la página se mueve, se cierra.
  useEffect(() => {
    if (!open || !list.current || !trigger.current) return
    const menu = list.current
    const rect = trigger.current.getBoundingClientRect()
    const below = rect.bottom + 4
    const fits = below + menu.offsetHeight < innerHeight - 8
    const fitsRight = rect.left + menu.offsetWidth < innerWidth - 8
    menu.style.left = `${fitsRight ? rect.left : Math.max(8, rect.right - menu.offsetWidth)}px`
    menu.style.top = `${fits ? below : Math.max(8, rect.top - menu.offsetHeight - 4)}px`
    options()[0]?.focus({ preventScroll: true })
    const close = () => menu.matches(':popover-open') && menu.hidePopover()
    addEventListener('scroll', close, { capture: true, passive: true })
    addEventListener('resize', close)
    return () => {
      removeEventListener('scroll', close, { capture: true })
      removeEventListener('resize', close)
    }
  }, [open])

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Tab') return list.current?.hidePopover()
    const all = options()
    const now = all.indexOf(document.activeElement as HTMLButtonElement)
    const next = { ArrowDown: now + 1, ArrowUp: now - 1, Home: 0, End: all.length - 1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    all.at(next % all.length)?.focus()
  }

  const opens = { ref: trigger, popoverTarget: id, 'aria-haspopup': 'menu', 'aria-expanded': open } as const

  return (
    <>
      {icon && text ? (
        <Button {...opens} icon={icon} size={size}>
          <span className={css.trigger}>
            {label}
            <ChevronDown size={14} aria-hidden />
          </span>
        </Button>
      ) : icon ? (
        <IconButton {...opens} icon={icon} label={label} size={size} />
      ) : (
        <button {...opens} type="button" aria-label={label} className={className}>
          {children}
        </button>
      )}
      <div
        ref={list}
        id={id}
        popover="auto"
        role="menu"
        aria-label={label}
        className={css.menu}
        onToggle={(event) => setOpen(event.newState === 'open')}
        onKeyDown={onKeyDown}
      >
        {header}
        {items.map(({ label: text, icon: Icon, onSelect, danger, disabled }) => (
          <button
            key={text}
            type="button"
            role="menuitem"
            tabIndex={-1}
            disabled={disabled}
            className={cx(css.item, danger && css.danger)}
            onClick={() => {
              list.current?.hidePopover()
              onSelect()
            }}
          >
            <Icon size={16} aria-hidden />
            {text}
          </button>
        ))}
      </div>
    </>
  )
}
