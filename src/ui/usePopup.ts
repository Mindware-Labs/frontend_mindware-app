import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent, type ToggleEvent } from 'react'

const GAP = 6
const EDGE = 8

type Options = {
  /** Medidas según el alto del campo, que crece en pantallas táctiles. Sin ancho, usa el del campo. */
  height: (control: number) => number
  width?: (control: number) => number
  minWidth?: number
  /** Si no cabe, se acorta y se desplaza por dentro. Si no, se mueve para verse entero. */
  shrink?: boolean
  onOpen: () => void
  onBlur?: () => void
}

/**
 * Lo común a los campos que abren un panel: colocarlo, animarlo y cerrarlo.
 * El foco se queda siempre en el campo.
 */
export function usePopup({ height, width, minWidth = 0, shrink = false, onOpen, onBlur }: Options) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  // Se consulta el panel y no el estado, que llega un instante después de abrir.
  const isOpen = () => panel.current?.matches(':popover-open') ?? false
  const show = () => panel.current?.showPopover()
  const close = () => {
    if (isOpen()) panel.current?.hidePopover()
  }

  // Se coloca antes de mostrarse, para que la animación salga ya desde su sitio.
  const place = () => {
    if (!trigger.current || !panel.current) return
    const rect = trigger.current.getBoundingClientRect()
    const wanted = height(rect.height)
    const wide = Math.min(Math.max(width?.(rect.height) ?? rect.width, minWidth), innerWidth - EDGE * 2)
    const below = innerHeight - rect.bottom - GAP - EDGE
    const above = rect.top - GAP - EDGE
    const up = below < wanted && above > below
    const fits = shrink || Math.max(above, below) >= wanted
    Object.assign(panel.current.style, {
      left: `${Math.max(EDGE, Math.min(rect.left, innerWidth - wide - EDGE))}px`,
      width: `${wide}px`,
      top: up || !fits ? 'auto' : `${rect.bottom + GAP}px`,
      bottom: !fits ? `${EDGE}px` : up ? `${innerHeight - rect.top + GAP}px` : 'auto',
      maxHeight: `${!fits ? innerHeight - EDGE * 2 : shrink ? Math.min(up ? above : below, wanted) : up ? above : below}px`,
    })
    panel.current.dataset.side = up ? 'up' : 'down'
  }

  useEffect(() => {
    if (!open) return
    const onScroll = (event: Event) => {
      if (!panel.current?.contains(event.target as Node)) close()
    }
    addEventListener('scroll', onScroll, { capture: true, passive: true })
    addEventListener('resize', close)
    return () => {
      removeEventListener('scroll', onScroll, { capture: true })
      removeEventListener('resize', close)
    }
  }, [open])

  return {
    id,
    panel,
    open,
    isOpen,
    show,
    close,
    triggerProps: {
      ref: trigger,
      type: 'button' as const,
      role: 'combobox',
      popoverTarget: id,
      'aria-expanded': open,
      'aria-controls': id,
      // Firefox pulsa el botón al soltar la barra; ya se atendió al bajarla.
      onKeyUp: (event: KeyboardEvent) => {
        if (event.key === ' ') event.preventDefault()
      },
      onBlur: () => {
        close()
        onBlur?.()
      },
    },
    panelProps: {
      ref: panel,
      id,
      popover: 'auto' as const,
      // El clic en el panel no le quita el foco al campo.
      onMouseDown: (event: MouseEvent) => event.preventDefault(),
      onBeforeToggle: (event: ToggleEvent) => {
        if (event.newState !== 'open') return
        place()
        onOpen()
      },
      onToggle: (event: ToggleEvent) => setOpen(event.newState === 'open'),
    },
  }
}

/** Dentro de un modal, Escape cierra solo el panel. */
export const stopEscape = (event: KeyboardEvent) => {
  event.preventDefault()
  event.stopPropagation()
}
