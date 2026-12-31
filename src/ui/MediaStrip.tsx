import { ArrowLeft, ArrowRight, CircleAlert, X } from 'lucide-react'
import { useState } from 'react'
import { IconButton, Spinner } from './Button'
import { cx } from './cx'
import css from './MediaStrip.module.css'
import { Thumb } from './Thumb'

export type StripItem = {
  id: string
  name: string
  src?: string | null
  video?: boolean
  /** Subiendo, de 0 a 1. */
  progress?: number
  error?: string
}

/** Piezas en orden. Se ordenan arrastrando o con las flechas de cada una. */
export function MediaStrip({
  label,
  items,
  onMove,
  onRemove,
  current,
  onSelect,
}: {
  label: string
  items: StripItem[]
  onMove?: (from: number, to: number) => void
  onRemove?: (id: string) => void
  /** Con `onSelect` quedan solo las miniaturas: se elige una y sus acciones van fuera. */
  current?: number
  onSelect?: (index: number) => void
}) {
  const [dragged, setDragged] = useState<number>()
  const [over, setOver] = useState<number>()
  const stop = () => {
    setDragged(undefined)
    setOver(undefined)
  }
  const canMove = onMove !== undefined && items.length > 1
  return (
    <ol className={cx(css.strip, onSelect && css.thumbs)} aria-label={label}>
      {items.map(({ id, name, src, video, progress, error }, index) => (
        <li
          key={id}
          className={cx(dragged === index && css.dragged, over === index && dragged !== index && css.over)}
          draggable={canMove && progress === undefined}
          onDragStart={(event) => {
            event.dataTransfer.effectAllowed = 'move'
            setDragged(index)
          }}
          onDragOver={(event) => {
            if (dragged === undefined) return
            event.preventDefault()
            setOver(index)
          }}
          onDrop={(event) => {
            if (dragged === undefined) return
            event.preventDefault()
            if (dragged !== index) onMove?.(dragged, index)
            stop()
          }}
          onDragEnd={stop}
        >
          {onSelect ? (
            <button
              type="button"
              aria-label={`Pieza ${index + 1}: ${name}`}
              aria-current={index === current || undefined}
              onClick={() => onSelect(index)}
            >
              <Thumb src={src} video={video} size="lg" />
            </button>
          ) : (
            <>
              <Thumb src={src} video={video} size="lg" />
              <div className={css.text}>
                <strong>
                  {items.length > 1 && `${index + 1}. `}
                  {name}
                </strong>
                {progress !== undefined && !error && (
                  <span role="status">
                    <Spinner /> {progress < 1 ? `Subiendo ${Math.round(progress * 100)} %` : 'Preparando'}
                  </span>
                )}
                {error && (
                  <span className={css.error} role="alert">
                    <CircleAlert size={14} aria-hidden /> {error}
                  </span>
                )}
              </div>
              <div className={css.actions}>
                {canMove && progress === undefined && (
                  <>
                    <IconButton
                      size="sm"
                      icon={ArrowLeft}
                      label={`Mover ${name} antes`}
                      disabled={index === 0}
                      onClick={() => onMove(index, index - 1)}
                    />
                    <IconButton
                      size="sm"
                      icon={ArrowRight}
                      label={`Mover ${name} después`}
                      disabled={index === items.length - 1}
                      onClick={() => onMove(index, index + 1)}
                    />
                  </>
                )}
                {onRemove && <IconButton size="sm" icon={X} label={`Quitar ${name}`} onClick={() => onRemove(id)} />}
              </div>
            </>
          )}
        </li>
      ))}
    </ol>
  )
}
