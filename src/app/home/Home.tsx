import { Camera, ChartNoAxesColumn, FilePenLine, FolderUp, History, Plus, Send, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router'
import { ButtonLink, Panel, Progress, Skeleton, Stats, Thumb, today } from '../../ui'
import { api, ApiError } from '../api'
import type { Holiday, Planned } from '../calendar/planned'
import { progressOf } from '../campaigns/campaign'
import { addDays, showAgo, showLongDay, showMonth, showSlot } from '../dates'
import { Diary } from '../Diary'
import { useLoad } from '../hooks'
import type { CalendarChoice } from '../imports/types'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { formatName, newPostUrl, postUrl, thumbUrl } from '../posts/post'
import { usePerson } from '../session'
import css from './Home.module.css'
import { Todo } from './Todo'
import type { HomeData } from './types'
import { Week } from './Week'

/** Lo que completa el Inicio. Si falla, se ve sin ello. */
const extra = <T,>(path: string) =>
  api<T>('GET', path).catch((problem) => {
    if (problem instanceof ApiError) return undefined
    throw problem
  })

async function loadHome(): Promise<HomeData> {
  const from = today()
  const [home, agenda, calendars] = await Promise.all([
    api<Omit<HomeData, 'stories' | 'holidays' | 'calendars'>>('GET', '/home'),
    extra<{ planned: Planned[]; holidays: Holiday[] }>(`/calendar?from=${from}&to=${addDays(from, 6)}`),
    extra<CalendarChoice[]>('/imports/calendars'),
  ])
  return {
    ...home,
    stories: agenda?.planned.filter(({ format }) => format === 'historia') ?? [],
    holidays: agenda?.holidays ?? [],
    calendars,
  }
}

/** Lo primero del día: cómo está todo, qué hay que hacer, qué sale esta semana y cómo va el mes. */
export function Home() {
  const me = usePerson()
  const { data, error, reload } = useLoad(loadHome)
  const drafts = data?.mine.filter(({ comment }) => !comment).slice(0, 6) ?? []
  return (
    <>
      <PageHeader
        title={`Hola, ${me.name.split(' ')[0]}`}
        summary={data && <span className={css.date}>{showLongDay(data.today)}</span>}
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
          <Now data={data} />
          <div className={css.columns} data-cascade>
            <Todo data={data} reload={reload} />
            <Month data={data} />
          </div>
          <Week data={data} />
          <div className={css.columns} data-single={!drafts.length || undefined} data-cascade>
            <Panel icon={History} title="Actividad reciente" action={<Link to="/auditoria">Ver auditoría</Link>}>
              {data.activity.length ? (
                <Diary entries={data.activity.slice(0, 6)} />
              ) : (
                <p className={css.quiet}>Todavía no hay actividad.</p>
              )}
            </Panel>
            {drafts.length > 0 && (
              <Panel icon={FilePenLine} title="Tus borradores" action={<Link to="/publicaciones?estado=borrador">Ver todos</Link>}>
                <ul className={css.items}>
                  {drafts.map((item) => (
                    <li key={item.id}>
                      <Thumb src={thumbUrl(item.thumb)} video={item.format === 'reel'} />
                      <div>
                        <p className={css.title}>
                          <Link to={postUrl(item.id)}>{item.name}</Link>
                        </p>
                        <p>
                          {formatName(item.format)}, {item.scheduledAt ? `para el ${showSlot(item.scheduledAt)}` : `sin fecha, ${showAgo(item.updatedAt)}`}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
          </div>
        </>
      )}
    </>
  )
}

/** Las cuatro preguntas de siempre: ¿está saliendo?, ¿qué sale ahora?, ¿qué espera por mí?, ¿qué falta? */
function Now({ data }: { data: HomeData }) {
  const { connection, next, review, gaps } = data
  const [state, tone, detail] = connection.stoppedAt
    ? (['Detenido', 'danger', 'Nada sale hasta reanudarlo'] as const)
    : !connection.connected
      ? (['Sin conectar', 'danger', 'Nada se publica todavía'] as const)
      : connection.problem
        ? (['Con problemas', connection.accessLost ? 'danger' : 'warn', 'Mira qué pasa'] as const)
        : (['Conectado', 'ok', 'Lo programado sale solo'] as const)
  return (
    <Stats
      compact
      items={[
        { label: 'Instagram', value: state, icon: Camera, tone, detail, to: '/instagram' },
        {
          label: 'Próxima en salir',
          value: next ? showSlot(next.scheduledAt!) : 'Ninguna programada',
          icon: Send,
          tone: next ? 'accent' : 'neutral',
          detail: next?.name ?? 'Aprueba una para programarla',
          to: next ? postUrl(next.id) : '/publicaciones',
        },
        {
          label: 'Por aprobar',
          value: review || 'Ninguna',
          icon: ShieldCheck,
          tone: review ? 'warn' : 'neutral',
          detail: review ? 'Esperan una decisión' : 'Nada en revisión',
          to: '/aprobaciones',
        },
        {
          label: 'Por preparar esta semana',
          value: gaps.length || 'Ninguna',
          icon: FolderUp,
          tone: gaps.length ? 'warn' : 'neutral',
          detail: gaps.length ? 'Planeadas, sin publicación con fecha' : 'Lo planeado ya tiene su publicación',
          to: '/calendario?estado=planeada',
        },
      ]}
    />
  )
}

/** Cómo va el mes: lo publicado, los calendarios y las campañas. */
function Month({ data }: { data: HomeData }) {
  const { published, scheduled, pending, missing } = data.month
  const total = published + scheduled + pending + missing
  const calendar = data.calendars?.find(({ startsOn, endsOn }) => startsOn <= data.today && data.today <= endsOn)
  return (
    <Panel icon={ChartNoAxesColumn} title={`Cómo va ${showMonth(data.today).toLowerCase()}`} action={<Link to="/calendario">Ver el mes</Link>}>
      <div className={css.progress}>
        <section>
          <h4>
            Publicaciones <span>{total ? `${published} de ${total} publicadas` : 'Ninguna prevista'}</span>
          </h4>
          <Progress
            label="Publicaciones del mes"
            parts={[
              { label: 'Publicadas', value: published, tone: 'ok' },
              { label: 'Programadas', value: scheduled, tone: 'accent' },
              { label: 'Sin aprobar', value: pending, tone: 'warn' },
              { label: 'Por crear', value: missing, tone: 'neutral' },
            ]}
          />
        </section>
        {calendar && calendar.total > 0 && (
          <section>
            <h4>
              <Link to="/carga">Fotos y videos del calendario</Link>{' '}
              <span>
                {calendar.filled} de {calendar.total} subidas
              </span>
            </h4>
            <Progress
              label={`Fotos y videos de ${calendar.name}`}
              legend={false}
              parts={[{ label: 'Con foto o video', value: calendar.filled, tone: 'accent' }]}
              total={calendar.total}
            />
          </section>
        )}
        {data.campaigns.slice(0, 3).map((campaign) => (
          <section key={campaign.id}>
            <h4>
              <Link to={`/campanas/${campaign.id}`}>{campaign.name}</Link>{' '}
              <span>
                {campaign.published} de {campaign.target ?? campaign.total} publicadas
              </span>
            </h4>
            <Progress label={campaign.name} legend={false} parts={progressOf(campaign)} total={campaign.target ?? undefined} />
          </section>
        ))}
        {data.campaigns.length > 3 && <Link to="/campanas?estado=activa">Ver las {data.campaigns.length} campañas activas</Link>}
      </div>
    </Panel>
  )
}
