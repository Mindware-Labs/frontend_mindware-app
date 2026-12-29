import {
  CalendarClock,
  CalendarOff,
  Check,
  CircleAlert,
  Copy,
  Ellipsis,
  ExternalLink,
  LoaderCircle,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
  Undo2,
  Zap,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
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
import { momentAt, showMoment, showSlot } from '../dates'
import { Diary, type Entry } from '../Diary'
import { useDialog, useLoad } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { usePulse } from '../pulse'
import { useAction } from '../useAction'
import { Comments } from './Comments'
import { forPreview, formatName, pieceThumb, postUrl, type Format, type Outcome, type Post } from './post'
import { PostForm } from './PostForm'
import css from './Posts.module.css'
import { DeletePost } from './Posts'
import { PublishModal } from './PublishModal'
import { ScheduleModal } from './ScheduleModal'
import { draftOf, useDraft, type Draft, type Saving } from './useDraft'

/** Crear o abrir una publicación. */
export function PostPage() {
  const { id } = useParams()
  const location = useLocation()
  // Al guardarse por primera vez cambia la dirección, no la pantalla: se seguiría escribiendo en otra.
  const from = (location.state as { from?: string } | null)?.from
  return <PostScreen key={from ?? (id === 'nueva' ? location.key : id)} id={id!} />
}

function PostScreen({ id }: { id: string }) {
  const [isNew] = useState(id === 'nueva')
  const [turn, setTurn] = useState(0)
  const { data, error, reload } = useLoad(async () => (isNew ? null : api<Post>('GET', `/posts/${id}`)))
  if (isNew) return <Editor />
  if (error?.status === 404) {
    return (
      <EmptyState icon={CircleAlert} title="Esta publicación ya no existe" action={<ButtonLink to="/publicaciones">Ver las demás</ButtonLink>}>
        Alguien la eliminó. Sus últimos datos están en la auditoría.
      </EmptyState>
    )
  }
  if (error) return <LoadError error={error} retry={reload} />
  if (!data) return <Skeleton height="20rem" />
  return (
    <Editor
      key={turn}
      start={data}
      onReload={async () => {
        await reload()
        setTurn(turn + 1)
      }}
    />
  )
}

/** Lo que ya se sabe de una publicación nueva, por ejemplo al crearla desde un día. */
function useNewDraft() {
  const [query] = useSearchParams()
  const [initial] = useState(() => {
    const day = query.get('dia')
    const at = day && momentAt(day, query.get('hora') ?? '09:00')
    const format = query.get('formato')
    const draft: Draft = {
      title: '',
      format: (['imagen', 'carrusel', 'reel'].includes(format ?? '') ? format : 'imagen') as Format,
      caption: '',
      note: '',
      media: [],
      cover: null,
      campaignId: query.get('campana'),
      aiUsed: false,
    }
    return { draft, at: at && new Date(at) > new Date() ? at : null }
  })
  return initial
}

function Editor({ start, onReload }: { start?: Post; onReload?: () => Promise<void> }) {
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const pulse = usePulse()
  const { running, run } = useAction()
  const initial = useNewDraft()
  const [post, setPost] = useState(start)
  const here = useRef(true)
  useEffect(() => {
    here.current = true
    return () => {
      here.current = false
    }
  }, [])

  const work = useDraft(
    start ? draftOf(start) : initial.draft,
    post,
    (saved) => {
      setPost(saved)
      if (!post && here.current) void navigate(postUrl(saved.id), { replace: true, state: { from: location.key } })
    },
    initial.at,
  )
  const { draft, change, flush, state } = work

  const scheduling = useDialog<Post>()
  const publishing = useDialog<Post>()
  const deleting = useDialog<true>()

  const locked = post?.status === 'publicada' || post?.leaving
  const username = pulse.username

  /** Antes de cualquier acción se guarda lo que falte. */
  const act = (name: string, task: (post: Post) => Promise<unknown>, done?: string) =>
    run(
      name,
      async () => {
        const saved = await flush()
        if (saved) await task(saved)
        await pulse.refresh()
      },
      done,
    )

  const send = () =>
    act('submit', async ({ id }) => {
      const [outcome] = await api<Outcome[]>('POST', '/posts/submit', { ids: [id] })
      setPost(await api<Post>('GET', `/posts/${id}`))
      if (outcome!.ok) toast({ title: 'Enviada a revisión', detail: 'Avisamos al resto del equipo.' })
      else toast({ tone: 'danger', title: outcome!.message! })
    })
  const retry = () => act('retry', async ({ id }) => setPost(await api<Post>('POST', `/posts/${id}/retry`)), 'Saldrá en unos segundos')
  const withdraw = (done: string) =>
    act('withdraw', async ({ id }) => setPost(await api<Post>('POST', `/posts/${id}/withdraw`)), done)
  const removeDate = () =>
    act(
      'undate',
      async ({ id }) =>
        setPost((await api<{ post: Post }>('POST', `/posts/${id}/schedule`, { at: null, confirm: true })).post),
      post?.status === 'programada' ? 'Programación cancelada' : 'Fecha quitada',
    )
  const openSchedule = () => act('schedule', async (saved) => scheduling.show(saved))
  const openPublish = () => act('publish', async (saved) => publishing.show(saved))

  const status = post?.status ?? 'borrador'
  const approved = status === 'aprobada' || status === 'programada'

  const primary = !post || status === 'borrador' ? (
    <Button variant="primary" icon={Send} loading={running === 'submit'} disabled={!post && state === 'saved'} onClick={() => void send()}>
      Enviar a revisión
    </Button>
  ) : status === 'en_revision' ? (
    <ButtonLink to={`/aprobaciones/${post.id}`} variant="primary" icon={ShieldCheck}>
      Revisar
    </ButtonLink>
  ) : status === 'aprobada' ? (
    <Button variant="primary" icon={CalendarClock} loading={running === 'schedule'} onClick={() => void openSchedule()}>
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

  const items: MenuItem[] = post
    ? [
        ...(locked
          ? []
          : [
              { label: post.scheduledAt ? 'Cambiar la fecha' : 'Poner fecha', icon: CalendarClock, onSelect: () => void openSchedule() },
              ...(post.scheduledAt
                ? [
                    {
                      label: status === 'programada' ? 'Cancelar la programación' : 'Quitar la fecha',
                      icon: CalendarOff,
                      onSelect: () => void removeDate(),
                    },
                  ]
                : []),
              { label: 'Publicar ahora', icon: Zap, onSelect: () => void openPublish() },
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
              async ({ id }) => {
                const copy = await api<{ id: string }>('POST', `/posts/${id}/duplicate`)
                await navigate(postUrl(copy.id))
              },
              'Publicación duplicada',
            ),
        },
        ...(locked ? [] : [{ label: 'Eliminar', icon: Trash2, danger: true, onSelect: () => deleting.show(true) }]),
      ]
    : []

  const cover = draft.cover && pieceThumb(draft.cover)

  return (
    <>
      <PageHeader
        title={post?.name ?? 'Publicación nueva'}
        action={
          <div className={css.row}>
            {!locked && <SavingState state={state} started={!!post} />}
            {items.length > 0 && <Menu icon={Ellipsis} label="Más acciones" items={items} />}
            {primary}
          </div>
        }
      />

      {state === 'conflict' && (
        <Notice
          tone="warn"
          title="Alguien la cambió mientras la editabas"
          action={<Button size="sm" onClick={() => void onReload?.()}>Cargar la última versión</Button>}
        >
          Tus últimos cambios no se guardaron. Cópialos antes de cargarla si los necesitas.
        </Notice>
      )}
      {state === 'failed' && (
        <Notice
          tone="danger"
          title={work.problem ?? 'No se pudo guardar'}
          action={<Button size="sm" onClick={() => void flush().catch(() => {})}>Guardar otra vez</Button>}
        />
      )}
      {post && <PostNotices post={post} retry={() => void retry()} retrying={running === 'retry'} />}

      <div className={css.editor} data-wide>
        <div className={css.column}>
          {locked && post ? (
            <Panel title="Texto">
              <p className={css.body}>{post.caption || 'Sin texto'}</p>
            </Panel>
          ) : (
            <PostForm draft={draft} change={change} checks={post?.checks ?? []} postId={post?.id} />
          )}
          {post && <Comments post={post} onChange={setPost} />}
          {post && <History id={post.id} revision={post.revision} />}
        </div>
        <aside className={css.side} aria-label="Vista previa y datos">
          <PostPreview
            username={username}
            caption={draft.caption}
            format={draft.format}
            pieces={forPreview(draft.media)}
            cover={cover ?? undefined}
          />
          <Panel title="Datos">
            <Details items={facts(post, initial.at)} />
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

function SavingState({ state, started }: { state: Saving; started: boolean }) {
  if (state === 'failed' || state === 'conflict') {
    return (
      <span className={css.saving} role="status">
        <CircleAlert size={15} aria-hidden /> Sin guardar
      </span>
    )
  }
  if (state === 'saved') {
    return started ? (
      <span className={css.saving} role="status">
        <Check size={15} aria-hidden /> Guardado
      </span>
    ) : null
  }
  return (
    <span className={css.saving}>
      <LoaderCircle size={15} aria-hidden /> Guardando
    </span>
  )
}

const facts = (post: Post | undefined, at: string | null) => {
  if (!post) {
    return [
      { label: 'Estado', value: 'Se guarda al empezar a escribir' },
      ...(at ? [{ label: 'Fecha', value: showSlot(at) }] : []),
    ]
  }
  return [
    { label: 'Estado', value: <StatusBadge status={post.status} /> },
    {
      label: post.publishedAt ? 'Publicada' : 'Fecha',
      value: post.publishedAt ? showMoment(post.publishedAt) : post.scheduledAt ? showSlot(post.scheduledAt) : 'Sin fecha',
    },
    { label: 'Formato', value: formatName(post.format) },
    { label: 'Campaña', value: post.campaignId ? <Link to={`/campanas/${post.campaignId}`}>{post.campaign}</Link> : 'Ninguna' },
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
    <Panel title="Historial" action={data && <Badge>{data.length}</Badge>}>
      {error ? <LoadError error={error} retry={reload} /> : data ? <Diary entries={data} /> : <Skeleton />}
    </Panel>
  )
}
