import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import css from './Tabs.module.css'

export function Tabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
  full,
  children,
}: {
  label: string
  tabs: { value: T; label: string; count?: number }[]
  value: T
  onChange: (value: T) => void
  /** Las pestañas se reparten todo el ancho, a partes iguales. */
  full?: boolean
  /** Contenido de la pestaña elegida. */
  children: ReactNode
}) {
  const id = useId()
  const list = useRef<HTMLDivElement>(null)
  // `turn` indica hacia dónde se cambió, para que el contenido entre por ese lado.
  const index = tabs.findIndex((tab) => tab.value === value)
  const [shown, setShown] = useState({ index, turn: 0 })
  if (shown.index !== index) setShown({ index, turn: Math.sign(index - shown.index) })

  // La línea se desliza hasta la pestaña elegida.
  useLayoutEffect(() => {
    const node = list.current
    if (!node) return
    const place = () => {
      const tab = node.querySelector<HTMLElement>('[aria-selected=true]')
      if (!tab) return
      node.style.setProperty('--x', `${tab.offsetLeft}px`)
      node.style.setProperty('--w', `${tab.offsetWidth}`)
    }
    place()
    const watch = new ResizeObserver(place)
    for (const tab of node.children) watch.observe(tab)
    return () => watch.disconnect()
  }, [value, tabs.length])

  const onKeyDown = (event: KeyboardEvent) => {
    const now = tabs.findIndex((tab) => tab.value === value)
    const next = { ArrowRight: now + 1, ArrowLeft: now - 1, Home: 0, End: tabs.length - 1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    const tab = tabs.at(next % tabs.length)
    if (!tab) return
    onChange(tab.value)
    document.getElementById(`${id}-${tab.value}`)?.focus()
  }

  return (
    <div>
      <div
        ref={list}
        role="tablist"
        aria-label={label}
        className={css.list}
        data-full={full || undefined}
        style={{ '--count': tabs.length, '--index': index } as CSSProperties}
        onKeyDown={onKeyDown}
      >
        {tabs.map((tab) => (
          <button
            key={tab.value}
            id={`${id}-${tab.value}`}
            type="button"
            role="tab"
            aria-selected={tab.value === value}
            aria-controls={`${id}-panel`}
            tabIndex={tab.value === value ? 0 : -1}
            className={css.tab}
            onClick={() => onChange(tab.value)}
          >
            {tab.label}
            {tab.count !== undefined && <span>{tab.count}</span>}
          </button>
        ))}
      </div>
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${value}`} className={css.panel}>
        <div key={value} className={css.view} data-turn={shown.turn || undefined}>
          {children}
        </div>
      </div>
    </div>
  )
}
