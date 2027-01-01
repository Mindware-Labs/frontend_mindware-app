import {
  AlignLeft,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CircleAlert,
  CircleCheck,
  GitCompare,
  LayoutGrid,
  LockKeyhole,
  Megaphone,
  MessagesSquare,
  Pencil,
  Route,
  TriangleAlert,
  Undo2,
  UserRound,
} from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import {
  Badge,
  Button,
  ButtonLink,
  EmptyState,
  IconButton,
  Modal,
  Notice,
  Panel,
  PostPreview,
  Segmented,
  Skeleton,
  Slide,
  Stats,
  Steps,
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
import { Excerpt } from '../posts/Excerpt'
import { editPostUrl, formatOf, forPreview, isByHand, isTall, pieceThumb, type Post, postUrl } from '../posts/post'
import { CheckList } from '../posts/PostForm'
import { Interaction, journey, postAlerts } from '../posts/PostPage'
import posts from '../posts/Posts.module.css'
import { ScheduleModal } from '../posts/ScheduleModal'
import { usePulse } from '../pulse'
import { ApproveModal } from './ApproveModal'
import { loadQueue, urgency } from './Queue'

export function Review() {
  const { id } = useParams()
  return <Reviewing key={id} id={id!} />
}

function Reviewing({ id }: { id: string }) {
  const navigate = useNavigate()
  const toast = useToast()
  const pulse = usePulse()
  const { data: loaded, error, reload } = useLoad(() => api<Post>('GET', `/posts/${id}`))
  const queue = useLoad(loadQueue).data ?? []
  const [changed, setChanged] = useState<Post>()
  // `turn` indica hacia qué lado se cambió de vista; al llegar, ninguno.
  const [{ view, turn }, setView] = useState<{ view: 'datos' | 'comentarios'; turn: number }>({ view: 'datos', turn: 0 })
  const approving = useDialog<true>()
  const returning = useDialog<true>()
  const scheduling = useDialog<true>()
  // Al cerrar la edición llega otra versión, y esa manda.
  useEffect(() => setChanged(undefined), [loaded])
  const post = changed ?? loaded

  const at = queue.findIndex((item) => item.id === id)
  const [previous, next] = [queue[at - 1], at < 0 ? undefined : queue[at + 1]]
  /** Tras decidir, a la siguiente; si no quedan, a la bandeja. */
  const goOn = () => {
    void pulse.refresh()
    const target = next ?? previous
    void navigate(target ? `/aprobaciones/${target.id}` : '/aprobaciones', { replace: true })
  }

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
  const alerts = postAlerts(post)
  const attention = alerts.length + post.checks.length + (waiting ? 0 : 1)
  const cover = post.cover && pieceThumb(post.cover)

  return (
    <>
      <PageHeader
        back={{ to: '/aprobaciones', label: 'Aprobaciones' }}
        title={post.name}
        summary={at >= 0 && queue.length > 1 && `${at + 1} de ${queue.length}`}
        tabs={
          <Segmented<typeof view>
            label="Vista de la revisión"
            value={view}
            onChange={(next) => setView({ view: next, turn: next === 'datos' ? -1 : 1 })}
            options={[
              { value: 'datos', label: 'Datos', icon: LayoutGrid },
              { value: 'comentarios', label: 'Comentarios', icon: MessagesSquare, count: post.comments.length },
            ]}
          />
        }
        action={
          <div className={posts.row}>
            {at >= 0 && queue.length > 1 && (
              <>
                <IconButton icon={ArrowLeft} label="Revisar la anterior" disabled={!previous} onClick={() => void navigate(`/aprobaciones/${previous!.id}`)} />
                <IconButton icon={ArrowRight} label="Revisar la siguiente" disabled={!next} onClick={() => void navigate(`/aprobaciones/${next!.id}`)} />
              </>
            )}
            {waiting && (
              <>
                <ButtonLink icon={Pencil} to={editPostUrl(id)}>
                  Corregir
                </ButtonLink>
                <Button icon={Undo2} onClick={() => returning.show(true)}>
                  Devolver
                </Button>
                <Button
                  variant="primary"
                  icon={CircleCheck}
                  disabled={blocked.length > 0}
                  onClick={() => approving.show(true)}
                >
                  Aprobar
                </Button>
              </>
            )}
          </div>
        }
      />
      <div className={posts.sheet} data-cascade data-tall={isTall(post.format) || undefined}>
        <div className={posts.lane}>
          <Stats
            compact
            items={[
              {
                label: 'Sale',
                value: post.scheduledAt ? showSlot(post.scheduledAt) : 'Sin fecha',
                icon: CalendarClock,
                detail: urgent ?? (post.scheduledAt ? 'Hora de República Dominicana' : 'Se pone al aprobarla'),
                action: !waiting ? undefined : (
                  <IconButton
                    icon={Pencil}
                    size="sm"
                    label={post.scheduledAt ? 'Cambiar la fecha' : 'Poner fecha'}
                    onClick={() => scheduling.show(true)}
                  />
                ),
              },
              {
                label: 'Formato',
                value: formatOf(post.format).label,
                icon: formatOf(post.format).icon,
                detail: post.media.length === 1 ? '1 pieza' : `${post.media.length} piezas`,
              },
              {
                label: 'Campaña',
                value: post.campaign ?? 'Ninguna',
                icon: Megaphone,
                detail: post.campaignId ? 'Abrir la campaña' : 'No pertenece a ninguna',
                to: post.campaignId ? `/campanas/${post.campaignId}` : undefined,
              },
              {
                label: 'Creada por',
                value: post.author,
                icon: UserRound,
                detail: post.submittedAt ? `Enviada ${showMoment(post.submittedAt)}` : showMoment(post.createdAt),
              },
            ]}
          />
          <Slide view={view} turn={turn}>
            {view === 'datos' ? (
              <div className={posts.facts}>
                {attention > 0 && (
                  <Panel
                    icon={TriangleAlert}
                    title={waiting && blocked.length ? 'Hay que corregirla antes de aprobar' : 'Por atender'}
                    action={<Badge tone="warn">{attention}</Badge>}
                  >
                    <div className={posts.form}>
                      {!waiting && (
                        <Notice title="Ya no está en revisión" action={<ButtonLink size="sm" to={postUrl(id)}>Abrirla</ButtonLink>}>
                          Alguien ya decidió sobre ella o la retiró.
                        </Notice>
                      )}
                      {alerts}
                      {post.checks.length > 0 && <CheckList checks={post.checks} />}
                    </div>
                  </Panel>
                )}
                {post.changes && (
                  <Panel icon={GitCompare} title="Qué cambió desde la última revisión">
                    <Changes change={post.changes} />
                  </Panel>
                )}
                <div className={posts.words}>
                  {post.format === 'historia' ? (
                    <Interaction post={post} />
                  ) : (
                    <Excerpt
                      icon={AlignLeft}
                      title="Texto"
                      name={post.name}
                      description="Lo que acompaña a la publicación en Instagram."
                      text={post.caption || 'Sin texto'}
                      action={post.aiUsed && <Badge tone="accent">Con ayuda de IA</Badge>}
                    />
                  )}
                  {post.note && (
                    <Excerpt
                      icon={LockKeyhole}
                      title="Nota interna"
                      name={post.name}
                      description="Solo la ve el equipo. No se publica."
                      text={post.note}
                      action={<Badge>Solo el equipo</Badge>}
                    />
                  )}
                </div>
                <Panel icon={Route} title="Recorrido">
                  <Steps label="Recorrido de la publicación" steps={journey(post)} row />
                </Panel>
              </div>
            ) : (
              <Comments post={post} onChange={setChanged} />
            )}
          </Slide>
        </div>
        <PostPreview
          username={pulse.username}
          caption={post.caption}
          interaction={post.interaction}
          format={post.format}
          pieces={forPreview(post.media)}
          cover={cover ?? undefined}
        />
      </div>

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
      <ApproveModal
        key={`a${approving.key}`}
        post={post}
        username={pulse.username}
        open={approving.open}
        onClose={() => {
          approving.close()
          // La fecha pudo guardarse aunque no se llegara a aprobar.
          void reload()
        }}
        onDone={(at) => {
          const byHand = isByHand(post)
          toast({
            title: 'Aprobada',
            detail: at
              ? `${byHand ? 'Hay que publicarla' : 'Saldrá'} ${showSlot(at)}`
              : byHand
                ? 'Ya se puede publicar desde Instagram.'
                : 'Saldrá en unos segundos. Te avisaremos si algo falla.',
          })
          goOn()
        }}
      />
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
      eyebrow="Aprobaciones"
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
          value={body}
          onChange={(event) => setBody(event.target.value)}
          error={sending.of('body') ?? sending.general}
        />
      </form>
    </Modal>
  )
}
