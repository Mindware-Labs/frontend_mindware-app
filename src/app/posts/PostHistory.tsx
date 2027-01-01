import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  CornerUpLeft,
  History,
  LockKeyhole,
  Megaphone,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Undo2,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { Button, EmptyState, Modal, Segmented, Skeleton, Timeline, type TimelineItem, type Tone } from '../../ui'
import type { ApiError } from '../api'
import { Changes, changedKeys } from '../Changes'
import { dayOf, showDate, showLongDay, showTime } from '../dates'
import type { Entry } from '../Diary'
import { LoadError } from '../LoadError'
import css from './Posts.module.css'

type Look = { icon: LucideIcon; label: string; tone?: Tone }

const created: Look = { icon: Plus, label: 'Creación', tone: 'ok' }
const back: Look = { icon: Undo2, label: 'De vuelta', tone: 'warn' }
const date: Look = { icon: CalendarClock, label: 'Fecha', tone: 'accent' }
const campaign: Look = { icon: Megaphone, label: 'Campaña' }
const leaving: Look = { icon: Zap, label: 'Publicación', tone: 'accent' }
const trouble: Look = { icon: CircleAlert, label: 'Problema', tone: 'danger' }
const waiting: Look = { icon: CircleAlert, label: 'En espera', tone: 'warn' }

/** Icono, etiqueta y color de cada acción de la auditoría sobre una publicación. */
const looks: Record<string, Look> = {
  'post.created': created,
  'post.duplicated': created,
  'post.edited': { icon: Pencil, label: 'Cambio' },
  'post.ai_used': { icon: Sparkles, label: 'IA', tone: 'accent' },
  'post.submitted': { icon: Send, label: 'Revisión', tone: 'accent' },
  'post.approved': { icon: CircleCheck, label: 'Aprobación', tone: 'ok' },
  'post.returned': back,
  'post.withdrawn': back,
  'post.unapproved': back,
  'post.approval_lost': back,
  'post.scheduled': date,
  'post.moved': date,
  'post.date_removed': date,
  'post.schedule_cancelled': date,
  'post.campaign_changed': campaign,
  'post.campaign_closed': campaign,
  'post.publish_now': leaving,
  'post.retried': leaving,
  'post.published': { icon: CircleCheck, label: 'Publicada', tone: 'ok' },
  'post.published_by_hand': { icon: CircleCheck, label: 'Publicada', tone: 'ok' },
  'post.failed': trouble,
  'post.retry_planned': waiting,
  'post.missed': waiting,
  'post.held': waiting,
  'comment.created': { icon: LockKeyhole, label: 'Comentario', tone: 'warn' },
}
const other: Look = { icon: Check, label: 'Evento' }

const isComment = ({ action }: Entry) => action === 'comment.created'

/** «Hoy · jueves, 31 de diciembre». */
function dayTitle(iso: string) {
  const near = showDate(iso)
  const long = showLongDay(dayOf(iso))
  return near === 'hoy' || near === 'ayer' ? `${near === 'hoy' ? 'Hoy' : 'Ayer'} · ${long}` : long.charAt(0).toUpperCase() + long.slice(1)
}

type Filter = 'todos' | 'comentarios' | 'cambios'

/** Cronología completa de una publicación, en un cajón a la derecha: por días, con pasos numerados, filtro y orden invertible. */
export function PostHistory({
  name,
  entries,
  error,
  onRetry,
  open,
  onClose,
  onComments,
}: {
  name: string
  /** De lo más reciente a lo más antiguo. */
  entries?: Entry[]
  error: ApiError | null
  onRetry: () => void
  open: boolean
  onClose: () => void
  onComments: () => void
}) {
  const [filter, setFilter] = useState<Filter>('todos')
  const [oldest, setOldest] = useState(true)
  const all = entries ?? []
  const comments = all.filter(isComment).length

  const numbered = all.map((entry, index) => ({ entry, step: all.length - index }))
  const shown = numbered.filter(({ entry }) => filter === 'todos' || isComment(entry) === (filter === 'comentarios'))
  if (oldest) shown.reverse()
  const groups: { title: string; items: TimelineItem[] }[] = []
  for (const { entry, step } of shown) {
    const title = dayTitle(entry.at)
    if (groups.at(-1)?.title !== title) groups.push({ title, items: [] })
    groups.at(-1)!.items.push({
      id: entry.id,
      step,
      name: entry.actor,
      time: showTime(entry.at),
      dateTime: entry.at,
      ...(looks[entry.action] ?? other),
      children: <Detail entry={entry} />,
    })
  }

  return (
    <Modal
      size="side"
      open={open}
      onClose={onClose}
      eyebrow="Publicaciones · Auditoría y cronología"
      title="Historial de actividad"
      description={entries && `${name}. ${all.length} ${all.length === 1 ? 'registro' : 'registros'} en total.`}
      footnote="Esc para cerrar"
      footer={
        <>
          <Button icon={CornerUpLeft} onClick={onComments}>
            Ir a los comentarios
          </Button>
          <Button data-first-focus onClick={onClose}>
            Cerrar
          </Button>
        </>
      }
    >
      {error && <LoadError error={error} retry={onRetry} />}
      {!entries && !error && <Skeleton height="16rem" />}
      {entries && (
        <>
          <div className={css.sorting}>
            <Segmented<Filter>
              label="Qué se muestra del historial"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'todos', label: 'Todos', count: all.length },
                { value: 'comentarios', label: 'Comentarios', count: comments },
                { value: 'cambios', label: 'Cambios', count: all.length - comments },
              ]}
            />
            <Button size="xs" icon={oldest ? ArrowDown : ArrowUp} onClick={() => setOldest(!oldest)}>
              {oldest ? 'Ver lo más reciente primero' : 'Ver qué pasó primero'}
            </Button>
          </div>
          {groups.length ? (
            <Timeline groups={groups} />
          ) : (
            <EmptyState icon={History} title="No hay registros de este tipo">
              Elige «Todos» para ver el historial completo.
            </EmptyState>
          )}
        </>
      )}
    </Modal>
  )
}

/** Qué pasó y sus datos. La creación y las listas largas se despliegan a pedido; un cambio puntual queda a la vista. */
function Detail({ entry }: { entry: Entry }) {
  const [open, setOpen] = useState(false)
  const count = changedKeys(entry).length
  const folded = count > 3 || looks[entry.action] === created
  return (
    <>
      <p>{entry.sentence.charAt(0).toUpperCase() + entry.sentence.slice(1)}</p>
      {count > 0 && folded && (
        <div>
          <Button size="xs" icon={open ? ChevronUp : ChevronDown} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? 'Ocultar detalles' : `Ver detalles (${count})`}
          </Button>
        </div>
      )}
      {count > 0 && (!folded || open) && (
        <div className={css.data}>
          <Changes change={entry} />
        </div>
      )}
    </>
  )
}
