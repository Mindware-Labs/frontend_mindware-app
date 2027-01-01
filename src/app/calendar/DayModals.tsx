import { ArrowLeft, CalendarClock, CalendarOff, ExternalLink, History, NotebookText, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button, ButtonLink, Details, Modal, Notice, Panel, PostPreview, Skeleton, Slide, StatusBadge } from '../../ui'
import { api } from '../api'
import { showMoment, showSlot } from '../dates'
import { Diary, type Entry } from '../Diary'
import { useLoad } from '../hooks'
import { LoadError } from '../LoadError'
import { forPreview, formatName, isByHand, isTall, liveLink, pieceThumb, postUrl, type Post, type PostSummary } from '../posts/post'
import { usePulse } from '../pulse'
import { useAction } from '../useAction'
import css from './Calendar.module.css'
import type { Planned } from './planned'
import { BriefView } from './PlannedModal'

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
  // El concepto se ve en esta misma ventana, y se vuelve.
  const [{ reading, turn }, setView] = useState({ reading: false, turn: 0 })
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
  const live = full && liveLink(full)
  const free = full && full.status !== 'publicada' && !full.leaving
  return (
    <Modal
      eyebrow="Calendario"
      open={open}
      onClose={onClose}
      size="lg"
      busy={running !== undefined}
      title={post.name}
      description={reading ? 'Lo que pedía el calendario para esta publicación.' : undefined}
      stage={`${reading} ${!!data}`}
      footer={
        reading ? (
          <Button icon={ArrowLeft} onClick={() => setView({ reading: false, turn: -1 })}>
            Volver
          </Button>
        ) : (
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
            {live && (
              <ButtonLink to={live} external icon={ExternalLink}>
                Ver en Instagram
              </ButtonLink>
            )}
            <ButtonLink to={postUrl(post.id)} variant="primary">
              Abrir
            </ButtonLink>
          </>
        )
      }
    >
      <LoadError error={error} retry={reload} />
      {!data && !error && <Skeleton height="30rem" />}
      {data && full && (
        <Slide view={reading ? 'concepto' : 'publicacion'} turn={turn}>
          {reading && planned ? (
            <BriefView item={planned} />
          ) : (
            <div className={css.glance} data-tall={isTall(full.format) || undefined}>
              <div className={css.facts}>
                {full.failure && <Notice tone="danger" title="No se pudo publicar">{full.failure}</Notice>}
                <Panel icon={NotebookText} title="Detalles">
                  <Details
                    strong
                    items={[
                      { label: 'Estado', value: <StatusBadge status={full.status} /> },
                      {
                        label: full.publishedAt ? 'Salió' : 'Sale',
                        value: full.publishedAt ? showMoment(full.publishedAt) : full.scheduledAt ? showSlot(full.scheduledAt) : 'Sin fecha',
                      },
                      { label: 'Formato', value: formatName(full.format) },
                      ...(isByHand(full) ? [{ label: 'Interacción', value: `${full.interaction}. La publica una persona.` }] : []),
                      {
                        label: 'Campaña',
                        value: full.campaignId ? <Link to={`/campanas/${full.campaignId}`}>{full.campaign}</Link> : 'Ninguna',
                      },
                      ...(planned
                        ? [
                            {
                              label: 'Concepto',
                              value: (
                                <span className={css.concept}>
                                  <span>{planned.concept || planned.title}</span>
                                  <Button size="xs" onClick={() => setView({ reading: true, turn: 1 })}>
                                    Ver completo
                                  </Button>
                                </span>
                              ),
                            },
                          ]
                        : []),
                    ]}
                  />
                </Panel>
                <Panel icon={History} title="Historial">
                  <Diary entries={data.history} />
                </Panel>
              </div>
              <PostPreview
                username={username}
                caption={full.caption}
                interaction={full.interaction}
                format={full.format}
                pieces={forPreview(full.media)}
                cover={(full.cover && pieceThumb(full.cover)) ?? undefined}
              />
            </div>
          )}
        </Slide>
      )}
    </Modal>
  )
}
