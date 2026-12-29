import { useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import css from './Tabs.module.css'

export function Tabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
  children,
}: {
  label: string
  tabs: { value: T; label: string; count?: number }[]
  value: T
  onChange: (value: T) => void
  /** Contenido de la pestaña elegida. */
  children: ReactNode
}) {
  const id = useId()
  const list = useRef<HTMLDivElement>(null)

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
      <div ref={list} role="tablist" aria-label={label} className={css.list} onKeyDown={onKeyDown}>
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
        {children}
      </div>
    </div>
  )
}
