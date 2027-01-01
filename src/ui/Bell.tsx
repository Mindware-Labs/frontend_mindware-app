import { Bell as Icon } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import css from './Bell.module.css'
import { cx } from './cx'

const GAP = 8
const WIDTH = 352

export type BellProps = {
  /** Sin leer. Sin definir mientras no se sabe: así no suena al entrar en la app. */
  count?: number
  /** Lo que lleva el panel. Se crea al abrirlo por primera vez. */
  children: (panel: { open: boolean; close: () => void }) => ReactNode
}

/** Campana del pie del menú: cuenta lo que falta por leer, se mece cuando llega algo y abre su panel al lado. */
export function Bell({ count, children }: BellProps) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [used, setUsed] = useState(false)
  const [last, setLast] = useState(count)
  const [ring, setRing] = useState(0)
  if (count !== last) {
    setLast(count)
    if (count !== undefined && last !== undefined && count > last) setRing(ring + 1)
  }

  const close = () => {
    if (panel.current?.matches(':popover-open')) panel.current.hidePopover()
  }

  // Junto al menú y apoyado a la altura de la campana. Sin sitio al lado, sobre él.
  const place = () => {
    const node = panel.current
    const bell = trigger.current?.getBoundingClientRect()
    if (!node || !bell) return
    const side = trigger.current!.closest('[data-side-nav]')?.getBoundingClientRect().right ?? bell.right
    const width = Math.min(WIDTH, innerWidth - GAP * 2)
    const bottom = Math.max(GAP, innerHeight - bell.bottom)
    Object.assign(node.style, {
      left: `${Math.max(GAP, Math.min(side + GAP, innerWidth - width - GAP))}px`,
      width: `${width}px`,
      bottom: `${side + GAP + width + GAP > innerWidth ? innerHeight - bell.top + GAP : bottom}px`,
    })
  }

  useEffect(() => {
    if (!open) return
    addEventListener('resize', place)
    return () => removeEventListener('resize', place)
  }, [open])

  const label = count ? `Notificaciones, ${count} sin leer` : 'Notificaciones'
  return (
    <>
      <button
        ref={trigger}
        type="button"
        popoverTarget={id}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label}
        title={label}
        className={css.bell}
        data-pending={!!count || undefined}
      >
        <Icon key={ring} size={18} aria-hidden className={cx(ring > 0 && css.ring)} />
        {!!count && (
          <span key={`count-${ring}`} className={cx(css.count, ring > 0 && css.pop)} aria-hidden>
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        role="dialog"
        aria-label="Notificaciones"
        className={css.panel}
        onBeforeToggle={(event) => {
          if (event.newState !== 'open') return
          place()
          setUsed(true)
        }}
        onToggle={(event) => setOpen(event.newState === 'open')}
      >
        {used && children({ open, close })}
      </div>
    </>
  )
}
