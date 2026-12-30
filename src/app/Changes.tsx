import { Badge, StatusBadge, TextDiff, postStatus, type PostStatus } from '../ui'
import css from './Changes.module.css'
import { showClock, showFullDay, showSlot } from './dates'
import { formats, type Change } from './posts/post'

/** Nombre de cada dato que puede cambiar. Lo que no está aquí no se muestra. */
const names: Record<string, string> = {
  title: 'Título interno',
  caption: 'Texto',
  format: 'Formato',
  media: 'Piezas',
  cover: 'Portada',
  note: 'Nota interna',
  campaign: 'Campaña',
  status: 'Estado',
  scheduledAt: 'Fecha',
  comment: 'Comentario',
  body: 'Comentario',
  repeats: 'Repite la pieza de',
  permalink: 'En Instagram',
  failure: 'Motivo',
  problem: 'Problema',
  message: 'Mensaje',
  attempt: 'Intento',
  retryAt: 'Próximo intento',
  name: 'Nombre',
  goal: 'Objetivo',
  startsOn: 'Empieza',
  endsOn: 'Termina',
  owner: 'Responsable',
  link: 'Enlace',
  notes: 'Notas',
  target: 'Meta',
  slots: 'Días de publicación',
  holdPosts: 'Detiene lo programado',
  day: 'Día',
  reason: 'Motivo',
  account: 'Cuenta',
  saved: 'Guardadas',
  pending: 'Pendientes',
  deleted: 'Eliminadas',
  kept: 'Conservadas',
  published: 'Publicadas',
  returned: 'Devueltas a borrador',
  sheet: 'Excel',
  file: 'Excel',
  added: 'Nuevas',
  updated: 'Cambiadas',
  removed: 'Quitadas',
  failed: 'Con error, sin cargar',
  planned: 'Planeadas',
  files: 'Archivos originales',
  corrected: 'Lo que se corrigió',
  rows: 'Registros',
  email: 'Correo',
  subject: 'Asunto',
  to: 'Para',
  muted: 'Correos apagados',
  device: 'Equipo',
  invitedBy: 'Invitó',
}

const texts = new Set(['caption', 'note', 'notes', 'message', 'goal', 'comment', 'body', 'title'])
const weekdays = ['', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

type Slot = { weekday: number; at: string; format: string | null; topic: string }

function show(key: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return 'Nada'
  if (key === 'status') return postStatus[value as PostStatus]?.label ?? String(value)
  if (key === 'format') return formats.find((format) => format.value === value)?.label ?? String(value)
  if (key === 'scheduledAt' || key === 'retryAt') return showSlot(String(value))
  if (key === 'startsOn' || key === 'endsOn' || key === 'day') return showFullDay(String(value))
  if (typeof value === 'boolean') return value ? 'Sí' : 'No'
  if (key === 'media' && Array.isArray(value)) {
    const pieces = value as ({ name: string; alt: string } | string)[]
    if (!pieces.length) return 'Ninguna'
    return pieces
      .map((piece, index) =>
        typeof piece === 'string' ? `${index + 1}. Pieza` : `${index + 1}. ${piece.name}${piece.alt ? ` (${piece.alt})` : ''}`,
      )
      .join('\n')
  }
  if (key === 'slots' && Array.isArray(value)) {
    if (!value.length) return 'Ninguno'
    return (value as Slot[])
      .map((slot) => [weekdays[slot.weekday], showClock(slot.at), slot.format, slot.topic].filter(Boolean).join(', '))
      .join('\n')
  }
  if (key === 'corrected' && Array.isArray(value)) {
    if (!value.length) return 'Nada'
    return (value as { code: string; after: Record<string, unknown> }[])
      .map(({ code, after }) => `${code}: ${Object.keys(after).map((name) => (names[name] ?? name).toLowerCase()).join(', ')}`)
      .join('\n')
  }
  if (Array.isArray(value)) return value.length ? value.map(String).join('\n') : 'Nada'
  return typeof value === 'object' ? JSON.stringify(value) : String(value)
}

/** Datos que tiene sentido enseñar de un cambio. */
export const changedKeys = ({ before, after }: Change) =>
  [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])].filter((key) => key in names)

/** Valor anterior y nuevo de cada dato, con los textos comparados palabra por palabra. */
export function Changes({ change }: { change: Change }) {
  const { before, after } = change
  const keys = changedKeys(change)
  return (
    <dl className={css.changes}>
      {keys.map((key) => {
        const [old, now] = [before?.[key], after?.[key]]
        const both = before !== null && key in before && after !== null && key in after
        return (
          <div key={key}>
            <dt>{names[key]}</dt>
            <dd>
              {both && texts.has(key) ? (
                <TextDiff before={String(old ?? '')} after={String(now ?? '')} />
              ) : both && key === 'status' ? (
                <span className={css.pair}>
                  <Status value={old} /> a <Status value={now} />
                </span>
              ) : both ? (
                <span className={css.pair}>
                  <del>{show(key, old)}</del>
                  <span className="sr-only"> cambió a </span>
                  <ins>{show(key, now)}</ins>
                </span>
              ) : (
                <span className={css.value}>{show(key, now ?? old)}</span>
              )}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

const Status = ({ value }: { value: unknown }) =>
  String(value) in postStatus ? <StatusBadge status={value as PostStatus} /> : <Badge>{String(value)}</Badge>
