import { CalendarClock, CalendarOff, ExternalLink, FolderInput, Lightbulb, Plus, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button, ButtonLink, Details, Modal, Notice, PostPreview, Skeleton, StatusBadge } from '../../ui'
import { api } from '../api'
import { showMoment, showSlot } from '../dates'
import { Diary, type Entry } from '../Diary'
import { useDialog, useLoad } from '../hooks'
import { LoadError } from '../LoadError'
import { forPreview, formatName, newPostUrl, pieceThumb, postUrl, type Post, type PostSummary } from '../posts/post'
import { PostPicker } from '../posts/PostPicker'
import { usePulse } from '../pulse'
import { useAction } from '../useAction'
import { timeOf } from '../dates'
import css from './Calendar.module.css'
import type { Planned } from './planned'
import { BriefModal } from './PlannedModal'
import type { Slot } from './slots'

/** Vistazo a una publicación sin salir del calendario. */
export function PostModal({
  post,
  planned,
  open,
  onClose,
  onSchedule,
  onChanged,
}: {
  post: PostSummary
  /** Lo que pedía el calendario cargado, si nació de ahí. */
  planned?: Planned
  open: boolean
  onClose: () => void
  onSchedule: (post: PostSummary) => void
  onChanged: () => void
}) {
  const { username } = usePulse()
  const { running, run } = useAction()
  const reading = useDialog<Planned>()
  const { data, error, reload } = useLoad(async () => {
    const [full, history] = await Promise.all([
      api<Post>('GET', `/posts/${post.id}`),
      api<Entry[]>('GET', `/posts/${post.id}/history`),
    ])
    return { full, history }
  })
  const act = (name: string, task: () => Promise<unknown>, done: string) =>
    void run(name, task, done).then((ok) => {
      if (!ok) return
      onChanged()
      onClose()
    })
  const full = data?.full
  const free = full && full.status !== 'publicada' && !full.leaving
  return (
    <Modal
      eyebrow="Calendario"
      open={open}
      onClose={onClose}
      size="lg"
      busy={running !== undefined}
      title={post.name}
      footer={
        <>
          {free && full.scheduledAt && (
            <Button
              icon={CalendarOff}
              loading={running === 'undate'}
              onClick={() =>
                act(
                  'undate',
                  () => api('POST', `/posts/${post.id}/schedule`, { at: null, confirm: true }),
                  full.status === 'programada' ? 'Programación cancelada' : 'Fecha quitada',
                )
              }
            >
              {full.status === 'programada' ? 'Cancelar la programación' : 'Quitar la fecha'}
            </Button>
          )}
          {free && (
            <Button icon={CalendarClock} onClick={() => onSchedule(post)}>
              Cambiar la fecha
            </Button>
          )}
          {full && (full.status === 'fallida' || full.needsDecision) && (
            <Button
              icon={RotateCcw}
              loading={running === 'retry'}
              onClick={() => act('retry', () => api('POST', `/posts/${post.id}/retry`), 'Saldrá en unos segundos')}
            >
              {full.status === 'fallida' ? 'Reintentar' : 'Publicarla ya'}
            </Button>
          )}
          {full?.permalink && (
            <ButtonLink to={full.permalink} external icon={ExternalLink}>
              Ver en Instagram
            </ButtonLink>
          )}
          <ButtonLink to={postUrl(post.id)} variant="primary">
            Abrir
          </ButtonLink>
        </>
      }
    >
      <LoadError error={error} retry={reload} />
      {!data && !error && <Skeleton height="16rem" />}
      {data && full && (
        <div className={css.glance}>
          <PostPreview
            username={username}
            caption={full.caption}
            format={full.format}
            pieces={forPreview(full.media)}
            cover={(full.cover && pieceThumb(full.cover)) ?? undefined}
          />
          <div className={css.form}>
            {full.failure && <Notice tone="danger" title="No se pudo publicar">{full.failure}</Notice>}
            <Details
              items={[
                { label: 'Estado', value: <StatusBadge status={full.status} /> },
                {
                  label: full.publishedAt ? 'Salió' : 'Sale',
                  value: full.publishedAt ? showMoment(full.publishedAt) : full.scheduledAt ? showSlot(full.scheduledAt) : 'Sin fecha',
                },
                { label: 'Formato', value: formatName(full.format) },
                { label: 'Campaña', value: full.campaignId ? <Link to={`/campanas/${full.campaignId}`}>{full.campaign}</Link> : 'Ninguna' },
              ]}
            />
            {planned && (
              <div>
                <Button size="sm" icon={Lightbulb} onClick={() => reading.show(planned)}>
                  Ver el concepto
                </Button>
              </div>
            )}
            <h3>Historial</h3>
            <Diary entries={data.history.slice(0, 6)} />
          </div>
        </div>
      )}
      {reading.value && <BriefModal key={reading.key} item={reading.value} open={reading.open} onClose={reading.close} />}
    </Modal>
  )
}

/** Un espacio del plan sin publicación: se crea una, se elige un borrador o se salta el día. */
export function GapModal({
  slot,
  open,
  onClose,
  onSkip,
  onAssign,
}: {
  slot: Slot
  open: boolean
  onClose: () => void
  onSkip: (day: string) => void
  onAssign: (post: PostSummary, slot: Slot) => Promise<unknown>
}) {
  const [picking, setPicking] = useState(false)
  const create = newPostUrl({ dia: slot.day, hora: timeOf(slot.at), campana: slot.campaignId, formato: slot.format })
  const wants = [slot.format && formatName(slot.format), slot.topic, slot.campaign && `campaña ${slot.campaign}`].filter(Boolean)
  return (
    <Modal
      eyebrow="Calendario"
      open={open}
      onClose={onClose}
      size={picking ? 'lg' : 'md'}
      title={picking ? 'Elige una publicación sin fecha' : 'Falta publicación'}
      description={`${showSlot(slot.at)}${wants.length ? ` ${wants.join(', ')}.` : ''}`}
      footer={
        picking ? (
          <Button onClick={() => setPicking(false)}>Volver</Button>
        ) : (
          <>
            <Button icon={CalendarOff} onClick={() => onSkip(slot.day)}>
              Saltar día
            </Button>
            <Button icon={FolderInput} onClick={() => setPicking(true)}>
              Usar borrador
            </Button>
            <ButtonLink to={create} onClick={onClose} variant="primary" icon={Plus}>
              Crear
            </ButtonLink>
          </>
        )
      }
    >
      {picking && (
        <PostPicker
          undated
          emptyText="Todas tienen fecha. Crea una publicación nueva para este día."
          onPick={(post) => void onAssign(post, slot)}
        />
      )}
    </Modal>
  )
}
