import {
  AlignLeft,
  CalendarClock,
  CalendarOff,
  CircleAlert,
  Copy,
  ExternalLink,
  History as HistoryIcon,
  LayoutGrid,
  LockKeyhole,
  Megaphone,
  MessagesSquare,
  Route,
  TriangleAlert,
  Pencil,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
  Undo2,
  Zap,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import {
  Button,
  ButtonLink,
  Badge,
  EmptyState,
  IconButton,
  Menu,
  Notice,
  Panel,
  PostPreview,
  Skeleton,
  StatusBadge,
  Segmented,
  Slide,
  Stats,
  Steps,
  postStatus,
  useToast,
  type MenuItem,
  type Step,
} from '../../ui'
import { api } from '../api'
import { showMoment, showSlot } from '../dates'
import type { Entry } from '../Diary'
import { useDialog, useLoad } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { usePulse } from '../pulse'
import { useAction } from '../useAction'
import { Comments } from './Comments'
import { editPostUrl, formatName, formats, forPreview, type Outcome, pieceThumb, type Post, postUrl } from './post'
import { CheckList } from './PostForm'
import css from './Posts.module.css'
import { DeletePost } from './Posts'
import { Excerpt } from './Excerpt'
import { PostHistory } from './PostHistory'
import { PublishModal } from './PublishModal'
import { ScheduleModal } from './ScheduleModal'

const back = { to: '/publicaciones', label: 'Publicaciones' }
/** Lo que tarda en irse la ficha; lo mismo que dura `away` en los estilos. */
const LEAVE = 300

/** Todo lo de una publicación. Se edita aparte, en un modal. */
export function PostPage() {
  const { id } = useParams()
  return <PostScreen key={id} id={id!} />
}

function PostScreen({ id }: { id: string }) {
  const { data, error, reload } = useLoad(() => api<Post>('GET', `/posts/${id}`))
  // El listado manda el nombre, para que el título esté desde el primer momento.
  const { state } = useLocation() as { state: { name?: string } | null }
  if (error?.status === 404) {
    return (
      <EmptyState icon={CircleAlert} title="Esta publicación ya no existe" action={<ButtonLink to="/publicaciones">Ver las demás</ButtonLink>}>
        Alguien la eliminó. Sus últimos datos están en la auditoría.
      </EmptyState>
    )
  }
  if (error) return <LoadError error={error} retry={reload} />
  if (!data) {
    return (
      <>
        <PageHeader back={back} title={state?.name ?? 'Publicación'} />
        <div className={css.sheet}>
          <div className={css.lane}>
            <Skeleton height="5.5rem" />
            <Skeleton height="28rem" />
          </div>
          <Skeleton height="34rem" />
        </div>
      </>
    )
  }
  return <Detail loaded={data} />
}

const views = ['datos', 'comentarios'] as const
type View = (typeof views)[number]

function Detail({ loaded }: { loaded: Post }) {
  const navigate = useNavigate()
  const toast = useToast()
  const pulse = usePulse()
  const { running, run } = useAction()
  const [post, setPost] = useState(loaded)
  useEffect(() => setPost(loaded), [loaded])
  const { id } = post

  // `turn` indica hacia qué lado se cambió de vista, para que lo nuevo entre por ahí.
  const [{ view, turn }, setView] = useState<{ view: View; turn: number }>({ view: 'datos', turn: 0 })
  const [timeline, setTimeline] = useState(false)
  // La entrada se ve una vez: después, cambiar de pieza o un aviso nuevo no la repiten.
  const [arriving, setArriving] = useState(true)
  useEffect(() => {
    const timer = setTimeout(() => setArriving(false), 1800)
    return () => clearTimeout(timer)
  }, [])
  // Al volver, la ficha se va por donde vino y el listado entra por la izquierda.
  const [leaving, setLeaving] = useState(false)
  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(() => void navigate(back.to, { state: { returned: true } }), LEAVE)
    return () => clearTimeout(timer)
  }, [leaving, navigate])
  const leave = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) void navigate(back.to)
    else setLeaving(true)
  }
  const history = useLoad(() => api<Entry[]>('GET', `/posts/${id}/history`))
  // Cualquier cambio, también un comentario, deja un registro nuevo.
  const seen = useRef(post)
  const { reload: reloadHistory } = history
  useEffect(() => {
    if (seen.current === post) return
    seen.current = post
    void reloadHistory()
  }, [post, reloadHistory])

  const show = (next: View) => setView({ view: next, turn: Math.sign(views.indexOf(next) - views.indexOf(view)) })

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

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(post.caption)
      toast({ title: 'Texto copiado' })
    } catch {
      toast({ tone: 'danger', title: 'No se pudo copiar', detail: 'Selecciónalo y cópialo a mano.' })
    }
  }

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

  const duplicate = () =>
    void act(
      'duplicate',
      async () => {
        const copy = await api<{ id: string }>('POST', `/posts/${id}/duplicate`)
        await navigate(postUrl(copy.id))
      },
      'Publicación duplicada',
    )

  const items: MenuItem[] = [
    ...(locked
      ? []
      : [
          { label: 'Editar el contenido', icon: Pencil, onSelect: () => void navigate(editPostUrl(id)) },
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
    { label: 'Duplicar', icon: Copy, onSelect: duplicate },
    ...(locked ? [] : [{ label: 'Eliminar', icon: Trash2, danger: true, onSelect: () => deleting.show(true) }]),
  ]

  const alerts = postAlerts(post, { inside: true, retry: () => void retry(), retrying: running === 'retry' })
  const checks = locked ? [] : post.checks
  const attention = alerts.length + checks.length

  return (
    <>
      <PageHeader
        back={{ ...back, onLeave: leave }}
        title={post.name}
        tabs={
          <Segmented<View>
            label="Vista de la publicación"
            value={view}
            onChange={show}
            options={[
              { value: 'datos', label: 'Datos', icon: LayoutGrid },
              { value: 'comentarios', label: 'Comentarios', icon: MessagesSquare, count: post.comments.length },
            ]}
          />
        }
        action={
          <div className={css.row}>
            <Button
              icon={HistoryIcon}
              onClick={() => {
                setTimeline(true)
                void reloadHistory()
              }}
            >
              Historial{history.data && <span className={css.count}>{history.data.length}</span>}
            </Button>
            {locked ? (
              <Button icon={Copy} loading={running === 'duplicate'} onClick={duplicate}>
                Duplicar
              </Button>
            ) : (
              <Menu text icon={Pencil} label="Editar" items={items} />
            )}
            {primary}
          </div>
        }
      />

      <div className={css.sheet} data-arrive={arriving || undefined} data-leave={leaving || undefined} data-reel={post.format === 'reel' || undefined}>
        <div className={css.lane}>
          <div className={css.keys}>
            <Stats
              compact
              items={[
                { label: 'Estado', value: postStatus[status].label, icon: postStatus[status].icon, tone: postStatus[status].tone, detail: meaning(post) },
                {
                  label: post.publishedAt ? 'Salió' : 'Sale',
                  value: post.publishedAt ? showMoment(post.publishedAt) : post.scheduledAt ? showSlot(post.scheduledAt) : 'Sin fecha',
                  icon: CalendarClock,
                  detail: 'Hora de República Dominicana',
                  action: locked ? undefined : (
                    <IconButton
                      icon={Pencil}
                      size="sm"
                      label={post.scheduledAt ? 'Cambiar la fecha' : 'Poner fecha'}
                      onClick={() => scheduling.show(post)}
                    />
                  ),
                },
                {
                  label: 'Formato',
                  value: formatName(post.format),
                  icon: formats.find(({ value }) => value === post.format)!.icon,
                  detail: post.media.length === 1 ? '1 pieza' : `${post.media.length} piezas`,
                },
                {
                  label: 'Campaña',
                  value: post.campaign ?? 'Ninguna',
                  icon: Megaphone,
                  detail: post.campaignId ? 'Abrir la campaña' : 'No pertenece a ninguna',
                  to: post.campaignId ? `/campanas/${post.campaignId}` : undefined,
                },
              ]}
            />
          </div>
          <Slide view={view} turn={turn}>
            {view === 'datos' && (
              <div className={css.facts}>
                {attention > 0 && (
                  <Panel icon={TriangleAlert} title="Por atender" action={<Badge tone="warn">{attention}</Badge>}>
                    <div className={css.form}>
                      {alerts}
                      {checks.length > 0 && <CheckList checks={checks} />}
                    </div>
                  </Panel>
                )}
                <Panel icon={Route} title="Recorrido">
                  <Steps label="Recorrido de la publicación" steps={journey(post)} row />
                  {approved && (
                    <p className={css.aside}>
                      Si cambias el texto o las piezas, vuelve a borrador y habrá que aprobarla otra vez. Cambiar la fecha no le quita la
                      aprobación.
                    </p>
                  )}
                </Panel>
                <div className={css.words}>
                  <Excerpt
                    icon={AlignLeft}
                    title="Texto"
                    name={post.name}
                    description="Lo que acompaña a la publicación en Instagram."
                    text={post.caption || 'Sin texto'}
                    action={
                      <>
                        {post.aiUsed && <Badge tone="accent">Con ayuda de IA</Badge>}
                        {post.caption && (
                          <Button size="xs" icon={Copy} onClick={() => void copyText()}>
                            Copiar
                          </Button>
                        )}
                      </>
                    }
                  />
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
              </div>
            )}
            {view === 'comentarios' && <Comments post={post} onChange={setPost} />}
          </Slide>
        </div>
        <PostPreview
          username={pulse.username}
          caption={post.caption}
          format={post.format}
          pieces={forPreview(post.media)}
          cover={(post.cover && pieceThumb(post.cover)) ?? undefined}
        />
      </div>

      <PostHistory
        name={post.name}
        entries={history.data}
        error={history.error}
        onRetry={() => void reloadHistory()}
        open={timeline}
        onClose={() => setTimeline(false)}
        onComments={() => {
          setTimeline(false)
          show('comentarios')
        }}
      />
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

/** Qué supone el estado, en una frase. */
function meaning({ status, leaving, needsDecision, scheduledAt }: Post) {
  if (leaving) return 'Está saliendo ahora'
  if (needsDecision) return 'Espera tu decisión'
  return {
    borrador: 'Falta enviarla a revisión',
    en_revision: 'Falta que alguien la apruebe',
    aprobada: scheduledAt ? 'Tiene fecha puesta' : 'Le falta una fecha para salir',
    programada: 'Saldrá sola en su fecha',
    publicada: 'Ya está en Instagram',
    fallida: 'No se pudo publicar',
  }[status]
}

/** De quien la creó a su salida. Lo que se saltó, como la revisión al publicar directo, no aparece. */
function journey(post: Post): Step[] {
  const { status } = post
  const by = (who: string | null, at: string) => (who ? `${who}, ${showMoment(at)}` : showMoment(at))
  const steps: Step[] = [{ title: 'Creada', detail: by(post.author, post.createdAt), state: 'done' }]
  if (status === 'borrador') steps.push({ title: 'Enviar a revisión', state: 'waiting' })
  else if (post.submittedAt) steps.push({ title: 'Enviada a revisión', detail: by(post.submittedBy, post.submittedAt), state: 'done' })
  if (status === 'borrador' || status === 'en_revision') steps.push({ title: 'Aprobación', state: 'waiting' })
  else if (post.approvedAt) steps.push({ title: 'Aprobada', detail: by(post.approvedBy, post.approvedAt), state: 'done' })
  if (status === 'publicada') {
    steps.push({ title: 'Publicada', detail: post.publishedAt ? showMoment(post.publishedAt) : undefined, state: 'done' })
  } else if (status === 'fallida') steps.push({ title: 'No se publicó', state: 'failed' })
  else {
    steps.push({
      title: post.leaving ? 'Publicándose' : 'Publicación',
      detail: post.scheduledAt ? showSlot(post.scheduledAt) : 'Sin fecha',
      state: post.leaving ? 'active' : 'waiting',
    })
  }
  return steps
}

type AlertOptions = {
  /** Dentro de la ficha, que ya cuenta la aprobación en su recorrido. */
  inside?: boolean
  retry?: () => void
  retrying?: boolean
}

/** Lo que hay que saber antes de tocarla. */
export const PostNotices = ({ post }: { post: Post }) => <>{postAlerts(post)}</>

function postAlerts(post: Post, { inside, retry, retrying }: AlertOptions = {}) {
  const returned = post.status === 'borrador' ? post.comments.findLast(({ returned }) => returned) : undefined
  const twin = post.twins[0]
  const late = post.scheduledAt && ['borrador', 'en_revision'].includes(post.status) && new Date(post.scheduledAt) < new Date()
  return [
    post.leaving && <Notice key="saliendo" title="Se está publicando ahora">Espera un minuto y recarga para ver el resultado.</Notice>,
    !post.leaving && post.nextAttemptAt && post.attempts > 0 && post.status === 'programada' && (
      <Notice key="intento" tone="warn" title={`Falló el intento ${post.attempts} de 3`}>
        Se intentará otra vez sola: {showSlot(post.nextAttemptAt)} {post.failure}
      </Notice>
    ),
    post.status === 'fallida' && <Notice key="fallo" tone="danger" title="No se pudo publicar">{post.failure}</Notice>,
    post.needsDecision && (
      <Notice
        key="decision"
        tone="warn"
        title="Se atrasó y espera tu decisión"
        action={retry && <Button size="sm" loading={retrying} onClick={retry}>Publicarla ya</Button>}
      >
        Las publicaciones estuvieron detenidas cuando le tocaba salir. Publícala ya o cámbiale la fecha.
      </Notice>
    ),
    late && (
      <Notice key="tarde" tone="warn" title="Su fecha ya pasó sin que nadie la aprobara">
        No se publicó. Ponle otra fecha para que pueda salir.
      </Notice>
    ),
    returned && (
      <Notice key="devuelta" tone="warn" title={`${returned.author} la devolvió`}>
        {returned.body}
      </Notice>
    ),
    !inside && (post.status === 'aprobada' || post.status === 'programada') && !post.needsDecision && !post.leaving && (
      <Notice key="aprobada" tone="ok" title={post.scheduledAt ? 'Aprobada: saldrá sola' : 'Aprobada: le falta una fecha'}>
        Si cambias el texto o las piezas, vuelve a borrador y habrá que aprobarla otra vez. Cambiar la fecha no le quita la
        aprobación.
      </Notice>
    ),
    twin && post.status !== 'publicada' && (
      <Notice key="gemela" tone="warn" title={twin.same ? 'Usa las mismas piezas que otra' : 'Comparte una pieza con otra'} action={<StatusBadge status={twin.status} />}>
        <Link to={postUrl(twin.id)}>{twin.name}</Link>
        {twin.at ? `, ${showSlot(twin.at)}` : '.'}
      </Notice>
    ),
  ].filter(Boolean)
}
