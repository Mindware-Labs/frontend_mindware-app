import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Avatar, IconButton, Modal, Skeleton } from '../ui'
import { api } from './api'
import { Changes, changedKeys } from './Changes'
import { showDate, showMoment, showTime } from './dates'
import css from './Diary.module.css'
import { useLoad } from './hooks'

/** Un registro de la auditoría, ya escrito como frase. */
export type Entry = {
  id: number
  at: string
  actorId: string | null
  actor: string
  action: string
  sentence: string
  entityKind: string
  entityId: string | null
  entityName: string
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  children: number
  alive: boolean
}

/** Pantalla de aquello sobre lo que trata un registro, si todavía existe. */
export function entryUrl({ alive, entityKind, entityId }: Entry) {
  if (!alive) return undefined
  return { post: `/publicaciones/${entityId}`, campaign: `/campanas/${entityId}`, person: '/equipo', instagram: '/instagram' }[
    entityKind
  ]
}

/** Registros en orden. Pulsar uno enseña qué cambió; un lote se despliega. Con `days`, van agrupados por día. */
export function Diary({ entries, days }: { entries: Entry[]; days?: boolean }) {
  const [open, setOpen] = useState<Entry>()
  if (days) {
    const groups: { day: string; entries: Entry[] }[] = []
    for (const entry of entries) {
      const day = showDate(entry.at)
      if (groups.at(-1)?.day !== day) groups.push({ day, entries: [] })
      groups.at(-1)!.entries.push(entry)
    }
    return (
      <div className={css.days}>
        {groups.map((group) => (
          <section key={group.entries[0]!.id}>
            <h4>{group.day}</h4>
            <ol className={css.diary}>
              {group.entries.map((entry) => (
                <Line key={entry.id} entry={entry} onOpen={setOpen} short />
              ))}
            </ol>
          </section>
        ))}
        <EntryModal entry={open} onClose={() => setOpen(undefined)} />
      </div>
    )
  }
  return (
    <>
      <ol className={css.diary}>
        {entries.map((entry) => (
          <Line key={entry.id} entry={entry} onOpen={setOpen} />
        ))}
      </ol>
      <EntryModal entry={open} onClose={() => setOpen(undefined)} />
    </>
  )
}

/** Con `short`, solo la hora: el día ya se dice arriba. */
function Line({ entry, onOpen, short }: { entry: Entry; onOpen: (entry: Entry) => void; short?: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const url = entryUrl(entry)
  const more = changedKeys(entry).length > 0 || !entry.alive
  return (
    <li>
      <div className={css.line}>
        <Avatar name={entry.actor} />
        <div>
          <p>
            <strong>{entry.actor}</strong> {entry.sentence}
          </p>
          <span className={css.meta}>
            <time dateTime={entry.at}>{(short ? showTime : showMoment)(entry.at)}</time>
            {url && <Link to={url}>Abrir</Link>}
            {entry.children > 0 && (
              <a
                href="#lote"
                role="button"
                aria-expanded={expanded}
                onClick={(event) => {
                  event.preventDefault()
                  setExpanded(!expanded)
                }}
              >
                {expanded ? 'Ocultar' : `Ver las ${entry.children}`}
              </a>
            )}
          </span>
        </div>
        {more && <IconButton icon={ChevronRight} label="Ver el detalle" size="sm" onClick={() => onOpen(entry)} />}
      </div>
      {expanded && entry.entityId && <Batch id={entry.entityId} onOpen={onOpen} />}
    </li>
  )
}

function Batch({ id, onOpen }: { id: string; onOpen: (entry: Entry) => void }) {
  const { data, error } = useLoad(() => api<Entry[]>('GET', `/audit/${id}/batch`))
  if (error) return <p className={css.batch}>{error.message}</p>
  if (!data) return <Skeleton />
  return (
    <ol className={css.batch}>
      {data.map((entry) => (
        <Line key={entry.id} entry={entry} onOpen={onOpen} />
      ))}
    </ol>
  )
}

function EntryModal({ entry, onClose }: { entry?: Entry; onClose: () => void }) {
  const [last, setLast] = useState(entry)
  // Mientras se cierra, conserva lo que mostraba.
  if (entry && entry !== last) setLast(entry)
  return (
    <Modal
      eyebrow="Auditoría"
      open={!!entry}
      onClose={onClose}
      size="lg"
      title={last ? last.entityName || 'Detalle' : ''}
      description={last && `${last.actor} ${last.sentence}. ${showMoment(last.at)}`}
    >
      {last && (
        <>
          {!last.alive && last.entityKind === 'post' && <p className={css.gone}>Ya no existe. Estos son los datos que se guardaron.</p>}
          <Changes change={last} />
        </>
      )}
    </Modal>
  )
}
