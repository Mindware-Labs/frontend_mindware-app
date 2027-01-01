import { CalendarOff, CircleCheck, Clock, ListChecks, SearchX, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import {
  Badge,
  Button,
  ButtonLink,
  DateField,
  EmptyState,
  Filters,
  Modal,
  Notice,
  PostPreview,
  Skeleton,
  Stats,
  Table,
  useToast,
  type Column,
} from '../../ui'
import { api } from '../api'
import { dayOf } from '../dates'
import { useDialog, useLoad } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { formatName, forPreview, isByHand, type Outcome, pieceThumb, type Post, type PostSummary } from '../posts/post'
import { CampaignFilter, FormatFilter, PersonFilter } from '../posts/PostFilters'
import { PostName, showWhen } from '../posts/PostName'
import { usePulse } from '../pulse'
import { useAction } from '../useAction'
import { useFilters } from '../useFilters'
import css from './Review.module.css'

export const loadQueue = () => api<PostSummary[]>('GET', '/posts?status=en_revision')

const DAY = 24 * 3600_000
/** Sale en menos de 24 horas, o su hora ya pasó. */
export const urgency = (at: string | null) => {
  if (!at) return undefined
  const left = new Date(at).getTime() - Date.now()
  return left < 0 ? 'Su hora ya pasó' : left < DAY ? 'Sale en menos de 24 h' : undefined
}

export function Queue() {
  'use no memo' // Lee el reloj: tiene que calcularse otra vez en cada pintada.
  const navigate = useNavigate()
  const { data, error, reload } = useLoad(loadQueue)
  const { values, update, active, count, clear } = useFilters(['formato', 'campana', 'persona', 'dia'] as const)
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const approving = useDialog<PostSummary[]>()

  const rows = data?.filter(
    (post) =>
      (!values.formato || post.format === values.formato) &&
      (!values.campana || post.campaignId === values.campana) &&
      (!values.persona || post.authorId === values.persona) &&
      (!values.dia || (post.scheduledAt && dayOf(post.scheduledAt) === values.dia)),
  )

  // Llegan por fecha de salida: la primera es la más urgente.
  const next = rows?.[0]
  const hurried = data?.filter(({ scheduledAt }) => urgency(scheduledAt)).length ?? 0
  const undated = data?.filter(({ scheduledAt }) => !scheduledAt).length ?? 0

  const columns: Column<PostSummary>[] = [
    { id: 'name', header: 'Publicación', sort: ({ name }) => name, cell: (post) => <PostName post={post} /> },
    {
      id: 'when',
      header: 'Sale',
      sort: ({ scheduledAt }) => scheduledAt ?? '9',
      cell: (post) => {
        const urgent = urgency(post.scheduledAt)
        return (
          <div className={css.when}>
            {showWhen(post)}
            {urgent && (
              <Badge tone="danger" icon={Clock}>
                {urgent}
              </Badge>
            )}
          </div>
        )
      },
    },
    { id: 'format', header: 'Formato', cell: ({ format }) => formatName(format) },
    { id: 'campaign', header: 'Campaña', sort: ({ campaign }) => campaign ?? '', cell: ({ campaign }) => campaign ?? 'Ninguna' },
    { id: 'author', header: 'Creada por', sort: ({ author }) => author, cell: ({ author }) => author },
  ]

  return (
    <>
      <PageHeader
        title="Aprobaciones"
        action={
          next && (
            <ButtonLink to={`/aprobaciones/${next.id}`} variant="primary" icon={ShieldCheck}>
              Revisar la siguiente
            </ButtonLink>
          )
        }
      />
      <LoadError error={error} retry={reload} />
      {(rows || !error) && (
        <div className={css.queue} data-with={next ? true : undefined} data-cascade>
          <div className={css.lane}>
            {!!data?.length && (
              <Stats
                compact
                items={[
                  {
                    label: 'La siguiente',
                    value: next?.name ?? 'Ninguna con estos filtros',
                    icon: ShieldCheck,
                    tone: 'accent',
                    detail: next ? showWhen(next) : undefined,
                    to: next && `/aprobaciones/${next.id}`,
                  },
                  { label: 'Por aprobar', value: data.length, icon: ListChecks, detail: 'Esperan una decisión' },
                  {
                    label: 'Con prisa',
                    value: hurried || 'Ninguna',
                    icon: Clock,
                    tone: hurried ? 'danger' : 'neutral',
                    detail: 'Salen en menos de 24 h o ya pasó su hora',
                  },
                  { label: 'Sin fecha', value: undated || 'Ninguna', icon: CalendarOff, detail: 'Se pone al aprobarlas' },
                ]}
              />
            )}
            <Table
              fill
              caption="Publicaciones que esperan aprobación"
              noun={['por aprobar', 'por aprobar']}
              pageKey={Object.values(values).join('|')}
              toolbar={
                (active || !!data?.length) && (
                  <Filters count={count} onClear={clear}>
                    <FormatFilter value={values.formato} onChange={(formato) => update({ formato })} />
                    <CampaignFilter value={values.campana} onChange={(campana) => update({ campana })} />
                    <DateField compact label="Sale" value={values.dia} onChange={(dia) => update({ dia })} />
                    <PersonFilter value={values.persona} onChange={(persona) => update({ persona })} />
                  </Filters>
                )
              }
              columns={columns}
              rows={rows ?? []}
              loading={!rows}
              getId={({ id }) => id}
              rowLabel={({ name }) => name}
              onOpen={({ id }) => void navigate(`/aprobaciones/${id}`)}
              selected={selected}
              onSelect={setSelected}
              bulkActions={
                <Button
                  size="sm"
                  icon={CircleCheck}
                  onClick={() => approving.show(rows?.filter(({ id }) => selected.has(id)) ?? [])}
                >
                  Aprobar las elegidas
                </Button>
              }
              empty={
                active ? (
                  <EmptyState icon={SearchX} title="Ninguna coincide" action={<Button onClick={clear}>Limpiar filtros</Button>}>
                    Hay {data?.length ?? 0} en revisión con otros filtros.
                  </EmptyState>
                ) : (
                  <EmptyState icon={CircleCheck} title="No hay nada por aprobar">
                    Aquí aparecerá lo que el equipo envíe a revisión.
                  </EmptyState>
                )
              }
            />
          </div>
          {next && <NextPreview key={next.id} id={next.id} />}
        </div>
      )}
      <ApproveMany
        key={approving.key}
        posts={approving.value ?? []}
        open={approving.open}
        onClose={() => {
          approving.close()
          setSelected(new Set())
          void reload()
        }}
      />
    </>
  )
}

/** Cómo se ve la siguiente, para saber qué toca sin abrirla. */
function NextPreview({ id }: { id: string }) {
  const { username } = usePulse()
  const { data, error } = useLoad(() => api<Post>('GET', `/posts/${id}`))
  // Es una ayuda: si falla, la lista sigue sirviendo y la revisión dice qué pasó.
  if (error) return null
  return (
    <div className={css.next}>
      {data ? (
        <PostPreview
          username={username}
          caption={data.caption}
          interaction={data.interaction}
          format={data.format}
          pieces={forPreview(data.media)}
          cover={(data.cover && pieceThumb(data.cover)) ?? undefined}
        />
      ) : (
        <Skeleton height="36rem" />
      )}
    </div>
  )
}

/** Resumen antes de aprobar varias. Lo que no se pudo queda explicado ahí mismo. */
function ApproveMany({ posts, open, onClose }: { posts: PostSummary[]; open: boolean; onClose: () => void }) {
  const toast = useToast()
  const pulse = usePulse()
  const { running, run } = useAction()
  const [outcomes, setOutcomes] = useState<Outcome[]>()
  const repeated = outcomes?.filter((outcome) => outcome.repeated) ?? []
  const refused = outcomes?.filter(({ ok }) => !ok) ?? []

  const approve = (which: PostSummary[], repeat: boolean) =>
    run('approve', async () => {
      const results = await api<Outcome[]>('POST', '/posts/approve', {
        items: which.map(({ id, version }) => ({ id, version })),
        repeat,
      })
      const done = results.filter(({ ok }) => ok).length
      if (done) toast({ title: done === 1 ? '1 aprobada' : `${done} aprobadas` })
      await pulse.refresh()
      if (results.every(({ ok }) => ok)) onClose()
      else setOutcomes(results)
    })

  // Sin fecha, o si ya pasó, no se aprueban: se abren una a una para decidir cuándo salen.
  const dated = posts.filter(({ scheduledAt }) => scheduledAt && new Date(scheduledAt) > new Date())
  const undated = posts.length - dated.length
  const byHand = dated.filter(isByHand).length
  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow="Aprobaciones"
      busy={running !== undefined}
      title={outcomes ? 'Algunas no se aprobaron' : dated.length ? `¿Aprobar ${dated.length === 1 ? '1 publicación' : `${dated.length} publicaciones`}?` : 'Les falta el día y la hora'}
      description={
        outcomes
          ? 'Siguen en revisión. Las demás ya están aprobadas.'
          : [
              dated.length > byHand && (dated.length === 1 ? 'Saldrá sola en su fecha.' : 'Saldrán solas en su fecha.'),
              byHand > 0 && (byHand === 1 ? '1 historia la publica una persona: avisaremos a su hora.' : `${byHand} historias las publica una persona: avisaremos a su hora.`),
              undated === 1 && '1 no se puede aprobar todavía: ábrela para ponerle día y hora o publicarla ahora.',
              undated > 1 && `${undated} no se pueden aprobar todavía: ábrelas para ponerles día y hora o publicarlas ahora.`,
            ]
              .filter(Boolean)
              .join(' ')
      }
      footer={
        outcomes ? (
          <>
            <Button onClick={onClose}>Cerrar</Button>
            {repeated.length > 0 && (
              <Button
                variant="primary"
                loading={running !== undefined}
                onClick={() => void approve(posts.filter(({ id }) => repeated.some((outcome) => outcome.id === id)), true)}
              >
                Aprobar las repetidas
              </Button>
            )}
          </>
        ) : (
          <>
            <Button data-first-focus disabled={running !== undefined} onClick={onClose}>
              Cancelar
            </Button>
            <Button variant="primary" loading={running !== undefined} disabled={!dated.length} onClick={() => void approve(dated, false)}>
              Aprobar {dated.length || ''}
            </Button>
          </>
        )
      }
    >
      <ul className={css.summary}>
        {outcomes
          ? refused.map(({ id, name, message }) => (
              <li key={id}>
                <Notice tone="warn" title={name}>
                  {message}
                </Notice>
              </li>
            ))
          : posts.map((post) => (
              <li key={post.id}>
                <PostName post={post} />
                {dated.includes(post) ? (
                  <span>{showWhen(post)}</span>
                ) : (
                  <ButtonLink size="sm" to={`/aprobaciones/${post.id}`}>
                    Poner fecha
                  </ButtonLink>
                )}
              </li>
            ))}
      </ul>
    </Modal>
  )
}
