import { Plus, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Tone } from './Badge'
import css from './CalendarGrid.module.css'
import { cx } from './cx'
import { kindClass, type Kind } from './Kind'
import { Thumb } from './Thumb'

const names = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const label = new Intl.DateTimeFormat('es-DO', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const DRAG = 'application/x-mindware-item'

/** Días en semanas completas, de domingo a sábado. Cada día es un texto AAAA-MM-DD. */
export function CalendarGrid({
  caption,
  days,
  month,
  today,
  tall = false,
  labels,
  renderDay,
  onAdd,
  onMove,
  loading,
}: {
  caption: string
  days: string[]
  /** AAAA-MM. Los días de otros meses se ven apagados. */
  month?: string
  today: string
  tall?: boolean
  /** Nombre de algunos días, como un feriado. Va junto al número. */
  labels?: Record<string, string>
  renderDay: (day: string) => ReactNode
  /** Botón de cada día que no ha pasado. */
  onAdd?: (day: string) => void
  /** Al soltar un elemento sobre otro día. */
  onMove?: (id: string, day: string) => void
  /** Todavía se está pidiendo lo agendado. */
  loading?: boolean
}) {
  const [over, setOver] = useState<string>()
  const scroll = useRef<HTMLDivElement>(null)
  // `turn` indica hacia dónde se avanzó, para que los días entren por ese lado. Entre mes y semana no hay lado.
  const first = days[0] ?? ''
  const [shown, setShown] = useState({ first, tall, turn: 0 })
  if (shown.first !== first || shown.tall !== tall)
    setShown({ first, tall, turn: shown.tall === tall ? Math.sign(first.localeCompare(shown.first)) : 0 })
  // Pasada la entrada, lo que cambie por un filtro o al arrastrar se ve al momento.
  useEffect(() => {
    if (!shown.turn) return
    const timer = setTimeout(() => setShown((now) => ({ ...now, turn: 0 })), 1500)
    return () => clearTimeout(timer)
  }, [shown.first, shown.turn])
  // Si no cabe entero, se empieza por hoy.
  useEffect(() => {
    const cell = scroll.current?.querySelector<HTMLElement>('[aria-current]')
    if (cell) scroll.current!.scrollLeft = cell.offsetLeft
  }, [first])
  return (
    <div ref={scroll} className={css.scroll} role="region" aria-label={caption} aria-busy={loading || undefined} tabIndex={0}>
      <div className={css.grid} data-tall={tall || undefined}>
        {names.map((name) => (
          <div key={name} className={css.name} aria-hidden>
            {name.slice(0, 3)}
          </div>
        ))}
        <div key={first} className={css.days} data-turn={shown.turn || undefined}>
          {days.map((day, index) => {
            const past = day < today
            const column = index % 7
            // La cascada sigue el orden en que los días van llegando a su sitio.
            const wave = Math.floor(index / 7) + (shown.turn < 0 ? 6 - column : column)
            return (
              <section
                key={day}
                style={{ '--wave': wave } as CSSProperties}
                aria-label={label.format(new Date(`${day}T00:00:00Z`))}
                aria-current={day === today ? 'date' : undefined}
                className={cx(
                  css.day,
                  month !== undefined && !day.startsWith(month) && css.outside,
                  day === today && css.today,
                  over === day && css.over,
                )}
                onDragOver={(event) => {
                  if (!onMove || past || !event.dataTransfer.types.includes(DRAG)) return
                  event.preventDefault()
                  setOver(day)
                }}
                onDragLeave={(event) => !event.currentTarget.contains(event.relatedTarget as Node) && setOver(undefined)}
                onDrop={(event) => {
                  const id = event.dataTransfer.getData(DRAG)
                  setOver(undefined)
                  if (!id) return
                  event.preventDefault()
                  onMove?.(id, day)
                }}
              >
                <header>
                  <span>{Number(day.slice(8))}</span>
                  {labels?.[day] && <small title={labels[day]}>{labels[day]}</small>}
                  {onAdd && !past && (
                    <button type="button" aria-label={`Crear publicación el ${label.format(new Date(`${day}T00:00:00Z`))}`} onClick={() => onAdd(day)}>
                      <Plus size={14} aria-hidden />
                    </button>
                  )}
                </header>
                {renderDay(day)}
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/** Algo con hora dentro de un día. Con `dragId` se puede arrastrar a otro. */
export function CalendarItem({
  title,
  time,
  tone,
  kind,
  icon: Icon,
  status,
  thumb,
  dragId,
  onOpen,
}: {
  title: string
  time?: string
  /** Estado. Sin él, el texto toma el color del formato. */
  tone?: Tone
  /** Formato: tiñe la tarjeta. El estado sigue en el icono y la hora. */
  kind?: Kind
  icon: LucideIcon
  /** El color no va solo: esto lo dice en palabras. */
  status: string
  thumb?: string | null
  dragId?: string
  onOpen: () => void
}) {
  return (
    <button
      type="button"
      className={cx(css.item, kind && css.kind, kind && kindClass(kind), tone ? css[tone] : css.plain)}
      title={`${title} · ${status}`}
      draggable={dragId !== undefined}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData(DRAG, dragId!)
      }}
      onClick={onOpen}
    >
      {thumb !== undefined && <Thumb src={thumb} size="sm" />}
      <span className={css.text}>
        <span>
          <Icon size={12} aria-hidden />
          {time}
          <span className="sr-only">, {status}</span>
        </span>
        <strong>{title}</strong>
      </span>
    </button>
  )
}
