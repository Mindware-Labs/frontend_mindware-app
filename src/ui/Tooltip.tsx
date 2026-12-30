import { useEffect, useRef, type ReactNode } from 'react'
import css from './Tooltip.module.css'

/** Ayuda breve al señalar o enfocar. Nunca contiene información imprescindible. */
export function Tooltip({
  text,
  side = 'top',
  off = false,
  children,
}: {
  text: string
  side?: 'top' | 'right'
  /** Cuando el nombre ya se lee. */
  off?: boolean
  children: ReactNode
}) {
  const anchor = useRef<HTMLSpanElement>(null)
  const tip = useRef<HTMLSpanElement>(null)
  const timer = useRef<number>(undefined)

  const hide = () => {
    clearTimeout(timer.current)
    if (tip.current?.matches(':popover-open')) tip.current.hidePopover()
  }

  const show = (delay: number) => {
    clearTimeout(timer.current)
    if (off) return
    timer.current = window.setTimeout(() => {
      if (!anchor.current || !tip.current) return
      const rect = anchor.current.getBoundingClientRect()
      tip.current.showPopover()
      const { offsetWidth: width, offsetHeight: height } = tip.current
      if (side === 'right') {
        tip.current.style.left = `${rect.right + 8}px`
        tip.current.style.top = `${rect.top + rect.height / 2 - height / 2}px`
        return
      }
      const left = rect.left + rect.width / 2 - width / 2
      const above = rect.top - height - 6
      tip.current.style.left = `${Math.min(Math.max(left, 8), innerWidth - width - 8)}px`
      tip.current.style.top = `${above < 8 ? rect.bottom + 6 : above}px`
    }, delay)
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <span
      ref={anchor}
      className={css.anchor}
      onPointerEnter={(event) => event.pointerType === 'mouse' && show(side === 'right' ? 100 : 400)}
      onPointerLeave={hide}
      onPointerDown={hide}
      onFocus={(event) => event.target.matches(':focus-visible') && show(0)}
      onBlur={hide}
      onKeyDown={(event) => event.key === 'Escape' && hide()}
    >
      {children}
      <span ref={tip} popover="manual" className={css.tip} aria-hidden>
        {text}
      </span>
    </span>
  )
}
