import { ArrowLeft, ArrowRight, CircleAlert, CircleCheck, Clock, Pencil, Undo2 } from 'lucide-react'
import { useId, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import {
  Badge,
  Button,
  ButtonLink,
  Details,
  EmptyState,
  IconButton,
  Modal,
  Notice,
  Panel,
  PostPreview,
  Skeleton,
  TextArea,
  useToast,
} from '../../ui'
import { api } from '../api'
import { Changes } from '../Changes'
import { showMoment, showSlot } from '../dates'
import { useDialog, useLoad, useSubmit } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { Comments } from '../posts/Comments'
import { forPreview, formatName, pieceThumb, postUrl, type Outcome, type Post } from '../posts/post'
import { CheckList, PostForm } from '../posts/PostForm'
import { PostNotices } from '../posts/PostPage'
import posts from '../posts/Posts.module.css'
import { ScheduleModal } from '../posts/ScheduleModal'
import { draftOf, useDraft } from '../posts/useDraft'
import { usePulse } from '../pulse'
import { useAction } from '../useAction'
import { loadQueue, urgency } from './Queue'
import css from './Review.module.css'

export function Review() {
  const { id } = useParams()
  return <Reviewing key={id} id={id!} />
}

function Reviewing({ id }: { id: string }) {
  const navigate = useNavigate()
  const toast = useToast()
  const pulse = usePulse()
  const { running, run } = useAction()
  const { data: loaded, error, reload } = useLoad(() => api<Post>('GET', `/posts/${id}`))
  const queue = useLoad(loadQueue).data ?? []
  const [changed, setChanged] = useState<Post>()
  const [editing, setEditing] = useState(false)
  const [repeated, setRepeated] = useState<string>()
  const returning = useDialog<true>()
  const scheduling = useDialog<true>()
  const post = changed ?? loaded

  const at = queue.findIndex((item) => item.id === id)
  const [previous, next] = [queue[at - 1], at < 0 ? undefined : queue[at + 1]]
  /** Tras decidir, a la siguiente; si no quedan, a la bandeja. */
  const goOn = () => {
    void pulse.refresh()
    const target = next ?? previous
    void navigate(target ? `/aprobaciones/${target.id}` : '/aprobaciones', { replace: true })
  }

  const approve = (repeat: boolean) =>
    run('approve', async () => {
      const [outcome] = await api<Outcome[]>('POST', '/posts/approve', { items: [{ id, version: post!.version }], repeat })
      if (outcome!.ok) {
        toast({ title: 'Aprobada', detail: post!.scheduledAt ? `Saldrá ${showSlot(post!.scheduledAt)}` : 'Le falta una fecha para salir.' })
        return goOn()
      }
      if (outcome!.repeated) return setRepeated(outcome!.message)
      toast({ tone: 'danger', title: outcome!.message! })
      setChanged(await api<Post>('GET', `/posts/${id}`))
    })

  if (error?.status === 404) {
    return (
      <EmptyState icon={CircleAlert} title="Esta publicación ya no existe" action={<ButtonLink to="/aprobaciones">Ver las demás</ButtonLink>}>
        Alguien la eliminó.
      </EmptyState>
    )
  }
  if (error) return <LoadError error={error} retry={reload} />
  if (!post) return <Skeleton height="20rem" />

  const urgent = urgency(post.scheduledAt)
  const waiting = post.status === 'en_revision'
  const blocked = post.checks.filter(({ blocks }) => blocks)
  const cover = post.cover && pieceThumb(post.cover)

  return (
    <>
      <PageHeader
        title={post.name}
        action={
          <div className={posts.row}>
            {at >= 0 && queue.length > 1 && (
              <>
                <span className={posts.muted}>
                  {at + 1} de {queue.length}
                </span>
                <IconButton icon={ArrowLeft} label="Revisar la anterior" disabled={!previous} onClick={() => void navigate(`/aprobaciones/${previous!.id}`)} />
                <IconButton icon={ArrowRight} label="Revisar la siguiente" disabled={!next} onClick={() => void navigate(`/aprobaciones/${next!.id}`)} />
              </>
            )}
            {waiting && !editing && (
              <>
                <Button icon={Undo2} onClick={() => returning.show(true)}>
                  Devolver
                </Button>
                <Button
                  variant="primary"
                  icon={CircleCheck}
                  loading={running === 'approve'}
                  disabled={blocked.length > 0}
                  onClick={() => void approve(false)}
                >
                  Aprobar
                </Button>
              </>
            )}
          </div>
        }
      />
      {!waiting && (
        <Notice title="Ya no está en revisión" action={<ButtonLink size="sm" to={postUrl(id)}>Abrirla</ButtonLink>}>
          Alguien ya decidió sobre ella o la retiró.
        </Notice>
      )}
      <PostNotices post={post} />

      {editing ? (
        <Correct
          post={post}
          onSaved={setChanged}
          onDone={() => setEditing(false)}
        />
      ) : (
        <div className={css.review} data-wide>
          <div className={css.preview}>
            <PostPreview
              username={pulse.username}
              caption={post.caption}
              format={post.format}
              pieces={forPreview(post.media)}
              cover={cover ?? undefined}
            />
          </div>
          <div className={posts.column}>
            {post.checks.length > 0 && (
              <Panel title={blocked.length ? 'Hay que corregirla antes de aprobar' : 'Se podría mejorar'}>
                <CheckList checks={post.checks} />
              </Panel>
            )}
            {post.changes && (
              <Panel title="Qué cambió desde la última revisión">
                <Changes change={post.changes} />
              </Panel>
            )}
            <Panel
              title="Datos"
              action={
                waiting && (
                  <Button size="sm" icon={Pencil} onClick={() => setEditing(true)}>
                    Corregir aquí
                  </Button>
                )
              }
            >
              <Details
                items={[
                  {
                    label: 'Sale',
                    value: (
                      <span className={posts.row}>
                        {post.scheduledAt ? showSlot(post.scheduledAt) : 'Sin fecha'}
                        {urgent && (
                          <Badge tone="danger" icon={Clock}>
                            {urgent}
                          </Badge>
                        )}
                        {waiting && (
                          <Button size="sm" variant="ghost" onClick={() => scheduling.show(true)}>
                            {post.scheduledAt ? 'Cambiar' : 'Poner fecha'}
                          </Button>
                        )}
                      </span>
                    ),
                  },
                  { label: 'Formato', value: formatName(post.format) },
                  {
                    label: 'Campaña',
                    value: post.campaignId ? <Link to={`/campanas/${post.campaignId}`}>{post.campaign}</Link> : 'Ninguna',
                  },
                  { label: 'Nota interna', value: post.note || 'Ninguna' },
                  { label: 'Creada', value: `${post.author}, ${showMoment(post.createdAt)}` },
                  ...(post.submittedAt ? [{ label: 'Enviada', value: `${post.submittedBy}, ${showMoment(post.submittedAt)}` }] : []),
                  ...(post.aiUsed ? [{ label: 'IA', value: 'Ayudó con el texto' }] : []),
                ]}
              />
            </Panel>
            <Comments post={post} onChange={setChanged} />
          </div>
        </div>
      )}

      <ReturnModal
        key={returning.key}
        id={id}
        author={post.author}
        open={returning.open}
        onClose={returning.close}
        onDone={() => {
          toast({ title: 'Devuelta', detail: `Vuelve a borrador con tu comentario.` })
          goOn()
        }}
      />
      <ScheduleModal
        key={`s${scheduling.key}`}
        post={post}
        open={scheduling.open}
        onClose={scheduling.close}
        onDone={(saved) => {
          setChanged(saved)
          scheduling.close()
          toast({ title: 'Fecha guardada' })
        }}
      />
      <Modal
        open={repeated !== undefined}
        onClose={() => setRepeated(undefined)}
        busy={running !== undefined}
        size="sm"
        title="Esa pieza ya se usó"
        description={repeated}
        footer={
          <>
            <Button data-first-focus disabled={running !== undefined} onClick={() => setRepeated(undefined)}>
              Cancelar
            </Button>
            <Button variant="primary" loading={running !== undefined} onClick={() => void approve(true)}>
              Aprobar de todos modos
            </Button>
          </>
        }
      />
    </>
  )
}

/** Corregir un detalle sin salir de la revisión. */
function Correct({ post, onSaved, onDone }: { post: Post; onSaved: (post: Post) => void; onDone: () => void }) {
  const { draft, change, flush, problem } = useDraft(draftOf(post), post, onSaved)
  const { running, run } = useAction()
  return (
    <>
      {problem && <Notice tone="danger" title={problem} />}
      <div className={posts.column}>
        <PostForm draft={draft} change={change} checks={post.checks} postId={post.id} />
        <div className={posts.end}>
          <Button
            variant="primary"
            loading={running !== undefined}
            onClick={() => void run('save', flush, 'Corrección guardada').then((ok) => ok && onDone())}
          >
            Terminar corrección
          </Button>
        </div>
      </div>
    </>
  )
}

function ReturnModal({
  id,
  author,
  open,
  onClose,
  onDone,
}: {
  id: string
  author: string
  open: boolean
  onClose: () => void
  onDone: () => void
}) {
  const form = useId()
  const [body, setBody] = useState('')
  const sending = useSubmit(async () => {
    await api('POST', `/posts/${id}/return`, { body })
    onDone()
  })
  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={sending.busy}
      title="Devolver la publicación"
      description={`Vuelve a borrador y le avisamos a ${author}.`}
      footer={
        <>
          <Button disabled={sending.busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form={form} variant="primary" loading={sending.busy}>
            Devolver
          </Button>
        </>
      }
    >
      <form id={form} className={posts.form} noValidate onSubmit={sending.submit}>
        <TextArea
          label="Qué hay que cambiar"
          rows={4}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          error={sending.of('body') ?? sending.general}
        />
      </form>
    </Modal>
  )
}
