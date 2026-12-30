import {
  AlignLeft,
  CalendarClock,
  CalendarOff,
  CircleAlert,
  Copy,
  Ellipsis,
  ExternalLink,
  History as HistoryIcon,
  ListChecks,
  ListTree,
  Pencil,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
  Undo2,
  Zap,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import {
  Badge,
  Button,
  ButtonLink,
  Details,
  EmptyState,
  Menu,
  Notice,
  Panel,
  PostPreview,
  Skeleton,
  StatusBadge,
  useToast,
  type MenuItem,
} from '../../ui'
import { api } from '../api'
import { showMoment, showSlot } from '../dates'
import { Diary, type Entry } from '../Diary'
import { useDialog, useLoad } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { usePulse } from '../pulse'
import { useAction } from '../useAction'
import { Comments } from './Comments'
import { editPostUrl, formatName, forPreview, type Outcome, pieceThumb, type Post, postUrl } from './post'
import { CheckList } from './PostForm'
import css from './Posts.module.css'
import { DeletePost } from './Posts'
import { PublishModal } from './PublishModal'
import { ScheduleModal } from './ScheduleModal'

/** Todo lo de una publicación. Se edita aparte, en un modal. */
export function PostPage() {
  const { id } = useParams()
  return <PostScreen key={id} id={id!} />
}

function PostScreen({ id }: { id: string }) {
  const { data, error, reload } = useLoad(() => api<Post>('GET', `/posts/${id}`))
  if (error?.status === 404) {
    return (
      <EmptyState icon={CircleAlert} title="Esta publicación ya no existe" action={<ButtonLink to="/publicaciones">Ver las demás</ButtonLink>}>
        Alguien la eliminó. Sus últimos datos están en la auditoría.
      </EmptyState>
    )
  }
  if (error) return <LoadError error={error} retry={reload} />
  if (!data) return <Skeleton height="20rem" />
  return <Detail loaded={data} />
}

function Detail({ loaded }: { loaded: Post }) {
  const navigate = useNavigate()
  const toast = useToast()
  const pulse = usePulse()
  const { running, run } = useAction()
  const [post, setPost] = useState(loaded)
  useEffect(() => setPost(loaded), [loaded])
  const { id } = post

  const scheduling = useDialog<Post>()
  const publishing = useDialog<Post>()
  const deleting = useDialog<true>()

  const locked = post.status === 'publicada' || post.leaving

  const act = (name: string, task: () => Promise<unknown>, done?: string) =>
    run(
      name,
      async () => {
        await task()
        await pulse.refresh()
      },
      done,
    )

  const send = () =>
    act('submit', async () => {
      const [outcome] = await api<Outcome[]>('POST', '/posts/submit', { ids: [id] })
      setPost(await api<Post>('GET', `/posts/${id}`))
      if (outcome!.ok) toast({ title: 'Enviada a revisión', detail: 'Avisamos al resto del equipo.' })
      else toast({ tone: 'danger', title: outcome!.message! })
    })
  const retry = () => act('retry', async () => setPost(await api<Post>('POST', `/posts/${id}/retry`)), 'Saldrá en unos segundos')
  const withdraw = (done: string) =>
    act('withdraw', async () => setPost(await api<Post>('POST', `/posts/${id}/withdraw`)), done)
  const removeDate = () =>
    act(
      'undate',
      async () =>
        setPost((await api<{ post: Post }>('POST', `/posts/${id}/schedule`, { at: null, confirm: true })).post),
      post.status === 'programada' ? 'Programación cancelada' : 'Fecha quitada',
    )

  const { status } = post
  const approved = status === 'aprobada' || status === 'programada'

  const primary = status === 'borrador' ? (
    <Button variant="primary" icon={Send} loading={running === 'submit'} onClick={() => void send()}>
      Enviar a revisión
    </Button>
  ) : status === 'en_revision' ? (
    <ButtonLink to={`/aprobaciones/${post.id}`} variant="primary" icon={ShieldCheck}>
      Revisar
    </ButtonLink>
  ) : status === 'aprobada' ? (
    <Button variant="primary" icon={CalendarClock} onClick={() => scheduling.show(post)}>
      Programar
    </Button>
  ) : status === 'fallida' ? (
    <Button variant="primary" icon={RotateCcw} loading={running === 'retry'} onClick={() => void retry()}>
      Reintentar
    </Button>
  ) : status === 'publicada' && post.permalink ? (
    <ButtonLink to={post.permalink} external variant="primary" icon={ExternalLink}>
      Ver en Instagram
    </ButtonLink>
  ) : null

  const items: MenuItem[] = [
    ...(locked
      ? []
      : [
          { label: post.scheduledAt ? 'Cambiar la fecha' : 'Poner fecha', icon: CalendarClock, onSelect: () => scheduling.show(post) },
          ...(post.scheduledAt
            ? [
                {
                  label: status === 'programada' ? 'Cancelar la programación' : 'Quitar la fecha',
                  icon: CalendarOff,
                  onSelect: () => void removeDate(),
                },
              ]
            : []),
          { label: 'Publicar ahora', icon: Zap, onSelect: () => publishing.show(post) },
          ...(status === 'en_revision'
            ? [{ label: 'Retirar de revisión', icon: Undo2, onSelect: () => void withdraw('Retirada de revisión') }]
            : []),
          ...(approved
            ? [{ label: 'Retirar la aprobación', icon: Undo2, onSelect: () => void withdraw('Aprobación retirada') }]
            : []),
        ]),
    {
      label: 'Duplicar',
      icon: Copy,
      onSelect: () =>
        void act(
          'duplicate',
          async () => {
            const copy = await api<{ id: string }>('POST', `/posts/${id}/duplicate`)
            await navigate(postUrl(copy.id))
          },
          'Publicación duplicada',
        ),
    },
    ...(locked ? [] : [{ label: 'Eliminar', icon: Trash2, danger: true, onSelect: () => deleting.show(true) }]),
  ]

  const blocked = post.checks.some(({ blocks }) => blocks)

  return (
    <>
      <PageHeader
        back={{ to: '/publicaciones', label: 'Publicaciones' }}
        title={post.name}
        badge={<StatusBadge status={status} />}
        action={
          <div className={css.row}>
            <Menu icon={Ellipsis} label="Más acciones" items={items} />
            {!locked && (
              <ButtonLink to={editPostUrl(id)} icon={Pencil}>
                Editar
              </ButtonLink>
            )}
            {primary}
          </div>
        }
      />
      <PostNotices post={post} retry={() => void retry()} retrying={running === 'retry'} />

      <div className={css.editor}>
        <div className={css.column}>
          {!locked && post.checks.length > 0 && (
            <Panel icon={ListChecks} title={blocked ? 'Hay que corregirla antes de enviarla' : 'Se podría mejorar'}>
              <CheckList checks={post.checks} />
            </Panel>
          )}
          <Panel icon={AlignLeft} title="Texto">
            <p className={css.body}>{post.caption || 'Sin texto'}</p>
          </Panel>
          <Comments post={post} onChange={setPost} />
          <History id={id} revision={post.revision} />
        </div>
        <aside className={css.side} aria-label="Vista previa y datos">
          <PostPreview
            username={pulse.username}
            caption={post.caption}
            format={post.format}
            pieces={forPreview(post.media)}
            cover={(post.cover && pieceThumb(post.cover)) ?? undefined}
          />
          <Panel icon={ListTree} title="Datos">
            <Details items={facts(post)} />
          </Panel>
        </aside>
      </div>

      {scheduling.value && (
        <ScheduleModal
          key={`s${scheduling.key}`}
          post={scheduling.value}
          open={scheduling.open}
          onClose={scheduling.close}
          onDone={(next) => {
            setPost(next)
            scheduling.close()
            toast({ title: next.status === 'programada' ? 'Programada' : 'Fecha guardada', detail: next.scheduledAt ? showSlot(next.scheduledAt) : undefined })
          }}
        />
      )}
      {publishing.value && (
        <PublishModal
          key={`p${publishing.key}`}
          post={publishing.value}
          open={publishing.open}
          onClose={publishing.close}
          onDone={(next) => {
            setPost(next)
            publishing.close()
            toast({ title: 'Saldrá en unos segundos', detail: 'Te avisaremos si algo falla.' })
          }}
        />
      )}
      <DeletePost
        key={`d${deleting.key}`}
        post={post}
        open={deleting.open}
        onClose={deleting.close}
        onDone={() => void navigate('/publicaciones', { replace: true })}
      />
    </>
  )
}

const facts = (post: Post) => {
  return [
    { label: 'Estado', value: <StatusBadge status={post.status} /> },
    {
      label: post.publishedAt ? 'Publicada' : 'Fecha',
      value: post.publishedAt ? showMoment(post.publishedAt) : post.scheduledAt ? showSlot(post.scheduledAt) : 'Sin fecha',
    },
    { label: 'Formato', value: formatName(post.format) },
    { label: 'Campaña', value: post.campaignId ? <Link to={`/campanas/${post.campaignId}`}>{post.campaign}</Link> : 'Ninguna' },
    ...(post.note ? [{ label: 'Nota interna', value: post.note }] : []),
    { label: 'Creada', value: `${post.author}, ${showMoment(post.createdAt)}` },
    ...(post.status === 'en_revision' && post.submittedAt
      ? [{ label: 'Enviada', value: `${post.submittedBy}, ${showMoment(post.submittedAt)}` }]
      : []),
    ...(post.approvedAt ? [{ label: 'Aprobada', value: `${post.approvedBy}, ${showMoment(post.approvedAt)}` }] : []),
    ...(post.aiUsed ? [{ label: 'IA', value: 'Ayudó con el texto' }] : []),
  ]
}

/** Lo que hay que saber antes de tocarla. */
export function PostNotices({ post, retry, retrying }: { post: Post; retry?: () => void; retrying?: boolean }) {
  const returned = post.status === 'borrador' ? post.comments.findLast(({ returned }) => returned) : undefined
  const twin = post.twins[0]
  const late = post.scheduledAt && ['borrador', 'en_revision'].includes(post.status) && new Date(post.scheduledAt) < new Date()
  return (
    <>
      {post.leaving && <Notice title="Se está publicando ahora">Espera un minuto y recarga para ver el resultado.</Notice>}
      {!post.leaving && post.nextAttemptAt && post.attempts > 0 && post.status === 'programada' && (
        <Notice tone="warn" title={`Falló el intento ${post.attempts} de 3`}>
          Se intentará otra vez sola: {showSlot(post.nextAttemptAt)} {post.failure}
        </Notice>
      )}
      {post.status === 'fallida' && <Notice tone="danger" title="No se pudo publicar">{post.failure}</Notice>}
      {post.needsDecision && (
        <Notice
          tone="warn"
          title="Se atrasó y espera tu decisión"
          action={retry && <Button size="sm" loading={retrying} onClick={retry}>Publicarla ya</Button>}
        >
          Las publicaciones estuvieron detenidas cuando le tocaba salir. Publícala ya o cámbiale la fecha.
        </Notice>
      )}
      {late && (
        <Notice tone="warn" title="Su fecha ya pasó sin que nadie la aprobara">
          No se publicó. Ponle otra fecha para que pueda salir.
        </Notice>
      )}
      {returned && (
        <Notice tone="warn" title={`${returned.author} la devolvió`}>
          {returned.body}
        </Notice>
      )}
      {(post.status === 'aprobada' || post.status === 'programada') && !post.needsDecision && !post.leaving && (
        <Notice tone="ok" title={post.scheduledAt ? 'Aprobada: saldrá sola' : 'Aprobada: le falta una fecha'}>
          Si cambias el texto o las piezas, vuelve a borrador y habrá que aprobarla otra vez. Cambiar la fecha no le quita la
          aprobación.
        </Notice>
      )}
      {twin && post.status !== 'publicada' && (
        <Notice tone="warn" title={twin.same ? 'Usa las mismas piezas que otra' : 'Comparte una pieza con otra'} action={<StatusBadge status={twin.status} />}>
          <Link to={postUrl(twin.id)}>{twin.name}</Link>
          {twin.at ? `, ${showSlot(twin.at)}` : '.'}
        </Notice>
      )}
    </>
  )
}

function History({ id, revision }: { id: string; revision: number }) {
  const { data, error, reload } = useLoad(() => api<Entry[]>('GET', `/posts/${id}/history`))
  const seen = useRef(revision)
  useEffect(() => {
    if (seen.current === revision) return
    seen.current = revision
    void reload()
  }, [revision, reload])
  return (
    <Panel icon={HistoryIcon} title="Historial" action={data && <Badge>{data.length}</Badge>}>
      {error ? <LoadError error={error} retry={reload} /> : data ? <Diary entries={data} /> : <Skeleton />}
    </Panel>
  )
}
