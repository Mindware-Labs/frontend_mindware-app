import {
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CircleAlert,
  CircleCheck,
  FilePenLine,
  FileText,
  History,
  Hourglass,
  Megaphone,
  Plus,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router'
import { Button, ButtonLink, Notice, Panel, Progress, Skeleton, Stats, StatusBadge, Thumb, useToast } from '../../ui'
import { api } from '../api'
import type { PlannedFormat } from '../calendar/planned'
import { progressOf, type Campaign } from '../campaigns/campaign'
import { addDays, dayOf, showAgo, showClock, showLongDay, showMonth, showSlot, showTime } from '../dates'
import { Diary, type Entry } from '../Diary'
import { useDialog, useLoad } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { formatName, newPostUrl, postUrl, thumbUrl, type Format, type PostSummary } from '../posts/post'
import { ScheduleModal } from '../posts/ScheduleModal'
import { usePulse } from '../pulse'
import { usePerson } from '../session'
import { useAction } from '../useAction'
import css from './Home.module.css'

type HomeData = {
  failed: PostSummary[]
  late: PostSummary[]
  unapproved: PostSummary[]
  review: number
  connection: { connected: boolean; problem: string | null; problemAction: string | null; accessLost: boolean; stoppedAt: string | null }
  today: string
  week: PostSummary[]
  /** Lo planeado en el calendario que sigue sin publicación con fecha. */
  gaps: { id: string; day: string; at: string | null; format: PlannedFormat; title: string; postId: string | null }[]
  next: PostSummary | null
  month: { published: number; scheduled: number; pending: number; missing: number }
  campaigns: Campaign[]
  mine: {
    id: string
    name: string
    format: Format
    thumb: string | null
    scheduledAt: string | null
    updatedAt: string
    comment: string | null
    returnedBy: string | null
  }[]
  activity: Entry[]
}

export function Home() {
  const me = usePerson()
  const { data, error, reload } = useLoad(() => api<HomeData>('GET', '/home'))
  return (
    <>
      <PageHeader
        title={`Hola, ${me.name.split(' ')[0]}`}
        summary={data && <span className={css.month}>{showMonth(data.today)}</span>}
        action={
          <ButtonLink to={newPostUrl()} variant="primary" icon={Plus}>
            Crear publicación
          </ButtonLink>
        }
      />
      <LoadError error={error} retry={reload} />
      {!data && !error && <Skeleton height="20rem" />}
      {data && (
        <>
          <Stats
            items={[
              { label: 'Publicadas', value: data.month.published, icon: CircleCheck, tone: 'ok', to: '/publicaciones?estado=publicada' },
              { label: 'Programadas', value: data.month.scheduled, icon: CalendarClock, tone: 'accent', to: '/publicaciones?estado=programada' },
              { label: 'Pendientes', value: data.month.pending, icon: FilePenLine, tone: 'warn', to: '/calendario?vista=lista' },
              { label: 'Planeadas, sin publicación', value: data.month.missing, icon: CalendarPlus, to: '/calendario?estado=planeada' },
            ]}
          />
          <Attention data={data} reload={reload} />
          <div className={css.columns} data-cascade>
            <div className={css.column}>
              <Week data={data} />
              <Mine items={data.mine} />
            </div>
            <div className={css.column}>
              <Panel icon={Megaphone} title="Campañas activas" action={<Link to="/campanas">Ver todas</Link>}>
                {data.campaigns.length ? (
                  <ul className={css.campaigns}>
                    {data.campaigns.map((campaign) => (
                      <li key={campaign.id}>
                        <Link to={`/campanas/${campaign.id}`}>{campaign.name}</Link>
                        <Progress label={campaign.name} parts={progressOf(campaign)} total={campaign.target ?? undefined} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={css.quiet}>
                    <Megaphone size={16} aria-hidden /> Ninguna en este momento.
                  </p>
                )}
              </Panel>
              <Panel icon={History} title="Actividad reciente" action={<Link to="/auditoria">Ver auditoría</Link>}>
                {data.activity.length ? <Diary entries={data.activity} /> : <p className={css.quiet}>Todavía no hay actividad.</p>}
              </Panel>
            </div>
          </div>
        </>
      )}
    </>
  )
}

/** Lo que no puede esperar, y cómo resolverlo desde aquí. */
function Attention({ data, reload }: { data: HomeData; reload: () => Promise<void> }) {
  const toast = useToast()
  const pulse = usePulse()
  const { running, run } = useAction()
  const scheduling = useDialog<PostSummary>()
  const { connection, failed, late, unapproved, review, next } = data
  const retry = (post: PostSummary) =>
    void run(post.id, () => api('POST', `/posts/${post.id}/retry`).then(reload), 'Saldrá en unos segundos')
  const trouble = connection.stoppedAt || !connection.connected || connection.problem
  const calm = !trouble && !failed.length && !late.length && !unapproved.length && !review
  return (
    <>
      {connection.stoppedAt && (
        <Notice tone="danger" title="Todas las publicaciones están detenidas" action={<ButtonLink size="sm" to="/instagram">Ver la conexión</ButtonLink>}>
          Nada saldrá en Instagram hasta que alguien las reanude.
        </Notice>
      )}
      {!connection.connected ? (
        <Notice tone="warn" title="Instagram todavía no está conectado" action={<ButtonLink size="sm" to="/instagram">Conectar</ButtonLink>}>
          Puedes crear, aprobar y programar, pero nada se publicará.
        </Notice>
      ) : (
        connection.problem && (
          <Notice
            tone={connection.accessLost ? 'danger' : 'warn'}
            title={connection.problem}
            action={<ButtonLink size="sm" to="/instagram">Ver la conexión</ButtonLink>}
          >
            {connection.problemAction}
          </Notice>
        )
      )}
      {(failed.length > 0 || late.length > 0 || unapproved.length > 0) && (
        <Panel icon={CircleAlert} title="Necesita atención">
          <ul className={css.items}>
            {[...failed, ...late].map((post) => (
              <Item key={post.id} post={post} detail={post.failure ?? 'Se atrasó mientras las publicaciones estaban detenidas.'}>
                <Button size="sm" icon={CalendarClock} onClick={() => scheduling.show(post)}>
                  Cambiar fecha
                </Button>
                <Button size="sm" icon={RotateCcw} loading={running === post.id} onClick={() => retry(post)}>
                  {post.status === 'fallida' ? 'Reintentar' : 'Publicarla ya'}
                </Button>
              </Item>
            ))}
            {unapproved.map((post) => {
              const passed = new Date(post.scheduledAt!) < new Date()
              return (
                <Item
                  key={post.id}
                  post={post}
                  detail={passed ? 'Su hora pasó sin que nadie la aprobara. Ponle otra.' : 'Sale en menos de 24 horas y nadie la ha aprobado.'}
                >
                  <Button size="sm" icon={CalendarClock} onClick={() => scheduling.show(post)}>
                    Cambiar fecha
                  </Button>
                  {!passed && post.status === 'en_revision' && (
                    <ButtonLink size="sm" icon={ShieldCheck} to={`/aprobaciones/${post.id}`}>
                      Revisar
                    </ButtonLink>
                  )}
                </Item>
              )
            })}
          </ul>
        </Panel>
      )}
      {review > 0 && (
        <Notice
          title={review === 1 ? '1 publicación espera revisión' : `${review} publicaciones esperan revisión`}
          action={<ButtonLink size="sm" icon={Hourglass} to="/aprobaciones">Revisar</ButtonLink>}
        />
      )}
      {calm && (
        <Notice tone="ok" title="Todo al día">
          {next ? (
            <>
              La próxima es <Link to={postUrl(next.id)}>{next.name}</Link>, {showSlot(next.scheduledAt!)}
            </>
          ) : (
            'No hay nada programado todavía.'
          )}
        </Notice>
      )}
      {scheduling.value && (
        <ScheduleModal
          key={scheduling.key}
          post={scheduling.value}
          open={scheduling.open}
          onClose={scheduling.close}
          onDone={() => {
            scheduling.close()
            toast({ title: 'Fecha guardada' })
            void Promise.all([reload(), pulse.refresh()])
          }}
        />
      )}
    </>
  )
}

const Item = ({ post, detail, children }: { post: PostSummary; detail: string; children: React.ReactNode }) => (
  <li>
    <Thumb src={thumbUrl(post.thumb)} video={post.format === 'reel'} pieces={post.pieces} />
    <div>
      <p className={css.title}>
        <Link to={postUrl(post.id)}>{post.name}</Link> <StatusBadge status={post.status} />
      </p>
      <p>
        {post.scheduledAt && `${showSlot(post.scheduledAt)} `}
        {detail}
      </p>
    </div>
    <div className={css.actions}>{children}</div>
  </li>
)

function Week({ data }: { data: HomeData }) {
  const days = Array.from({ length: 7 }, (_, index) => addDays(data.today, index))
  return (
    <Panel icon={CalendarDays} title="Próximos 7 días" action={<Link to="/calendario?vista=semana">Ver la semana</Link>}>
      <ol className={css.week}>
        {days.map((day, index) => {
          const posts = data.week.filter((post) => dayOf(post.publishedAt ?? post.scheduledAt!) === day)
          const gaps = data.gaps.filter((item) => item.day === day)
          return (
            <li key={day}>
              <h4>{index === 0 ? 'Hoy' : index === 1 ? 'Mañana' : showLongDay(day)}</h4>
              <ul>
                {posts.map((post) => (
                  <li key={post.id}>
                    <span>{showTime(post.publishedAt ?? post.scheduledAt!)}</span>
                    <Link to={postUrl(post.id)}>{post.name}</Link>
                    <StatusBadge status={post.status} />
                  </li>
                ))}
                {gaps.map((item) => (
                  <li key={item.id}>
                    <span>{item.at ? showClock(item.at) : 'Sin hora'}</span>
                    <Link
                      to={
                        item.postId
                          ? postUrl(item.postId)
                          : newPostUrl({ dia: item.day, hora: item.at?.slice(0, 5), formato: item.format, plan: item.id })
                      }
                      className={css.gap}
                    >
                      <CalendarPlus size={14} aria-hidden /> Falta publicación: {item.title}
                    </Link>
                  </li>
                ))}
                {!posts.length && !gaps.length && <li className={css.nothing}>Nada previsto</li>}
              </ul>
            </li>
          )
        })}
      </ol>
    </Panel>
  )
}

function Mine({ items }: { items: HomeData['mine'] }) {
  return (
    <Panel icon={FilePenLine} title="Tus borradores" action={items.length > 0 && <Link to="/publicaciones?estado=borrador">Ver todos</Link>}>
      {items.length ? (
        <ul className={css.items}>
          {items.map((item) => (
            <li key={item.id}>
              <Thumb src={thumbUrl(item.thumb)} video={item.format === 'reel'} />
              <div>
                <p className={css.title}>
                  <Link to={postUrl(item.id)}>{item.name}</Link>
                </p>
                <p>
                  {item.comment ? `${item.returnedBy} la devolvió: ${item.comment}` : `${formatName(item.format)}, ${showAgo(item.updatedAt)}`}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className={css.quiet}>
          <FileText size={16} aria-hidden /> No tienes borradores ni devoluciones pendientes.
        </p>
      )}
    </Panel>
  )
}
