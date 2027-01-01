import { ArrowLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Avatar, Button, ButtonLink, IconButton, Modal, Skeleton } from '../ui'
import { api } from './api'
import { Changes, changedKeys } from './Changes'
import { showMoment } from './dates'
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

/** Registros en orden. Pulsar uno enseña qué cambió; un lote se despliega. */
export function Diary({ entries }: { entries: Entry[] }) {
  const [open, setOpen] = useState<Entry>()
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

function Line({ entry, onOpen }: { entry: Entry; onOpen: (entry: Entry) => void }) {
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
            <time dateTime={entry.at}>{showMoment(entry.at)}</time>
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

/** Un registro completo: qué cambió y, si es un lote, lo que lleva dentro. */
export function EntryModal({ entry, onClose }: { entry?: Entry; onClose: () => void }) {
  const [last, setLast] = useState(entry)
  const [inside, setInside] = useState<Entry>()
  // Mientras se cierra, conserva lo que mostraba.
  if (entry && entry !== last) {
    setLast(entry)
    setInside(undefined)
  }
  const shown = inside ?? last
  const url = shown && entryUrl(shown)
  const back = inside && last
  const gone = shown && !shown.alive && shown.entityKind === 'post'
  return (
    <Modal
      eyebrow="Auditoría"
      open={!!entry}
      onClose={onClose}
      size="lg"
      title={shown ? shown.entityName || 'Detalle' : ''}
      description={shown && `${shown.actor} ${shown.sentence}. ${showMoment(shown.at)}`}
      footer={
        (back || url) && (
          <>
            {back && (
              <Button icon={ArrowLeft} onClick={() => setInside(undefined)}>
                Volver al grupo
              </Button>
            )}
            {url && (
              <ButtonLink to={url} variant="primary">
                Abrir
              </ButtonLink>
            )}
          </>
        )
      }
    >
      {shown && (
        <>
          {gone && <p className={css.gone}>Ya no existe. Estos son los datos que se guardaron.</p>}
          {changedKeys(shown).length > 0 && <Changes change={shown} />}
          {shown.children > 0 && shown.entityId && <Batch key={shown.id} id={shown.entityId} onOpen={setInside} />}
          {!changedKeys(shown).length && !shown.children && <p className={css.none}>No hay más datos guardados de esto.</p>}
        </>
      )}
    </Modal>
  )
}
