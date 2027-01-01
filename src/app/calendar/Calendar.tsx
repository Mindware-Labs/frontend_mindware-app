import { CalendarDays, ChevronLeft, ChevronRight, CircleDot, Columns3, FileUp, Image, Lightbulb, List, Megaphone, Plus } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  Badge,
  Button,
  ButtonLink,
  CalendarGrid,
  CalendarItem,
  EmptyState,
  Filters,
  IconButton,
  Notice,
  Panel,
  Progress,
  Segmented,
  StatusBadge,
  Table,
  postStatus,
  today,
  useToast,
} from '../../ui'
import { api } from '../api'
import { addDays, dayOf, momentAt, showDay, showMonth, showSlot, showTime, timeOf, weekdayOf } from '../dates'
import { useDialog, useLoadBy } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { newPostUrl, thumbUrl, type Post, type PostSummary } from '../posts/post'
import { CampaignFilter, FilterSelect } from '../posts/PostFilters'
import { ScheduleModal } from '../posts/ScheduleModal'
import { useAction } from '../useAction'
import { useFilters } from '../useFilters'
import css from './Calendar.module.css'
import { PostModal } from './DayModals'
import { plannedFormat, plannedFormats, type Holiday, type Planned } from './planned'
import { FormatBadge, PlannedModal } from './PlannedModal'

type Span = { id: string; name: string; startsOn: string; endsOn: string; paused: boolean; closed: boolean }
type CalendarData = { posts: PostSummary[]; campaigns: Span[]; planned: Planned[]; holidays: Holiday[] }
type View = 'mes' | 'semana' | 'lista'

const PLANNED = 'planeada'
const statuses = [
  ...Object.entries(postStatus).map(([value, { label, icon }]) => ({ value, label, icon })),
  { value: PLANNED, label: 'Planeada', icon: Lightbulb },
]

/** Algo de un día: una publicación o algo planeado. */
type Entry = { at: string } & ({ post: PostSummary; item?: undefined } | { post?: undefined; item: Planned })

const plannedState = ({ postId }: Planned) => (postId ? 'Con borrador sin fecha' : 'Planeada')

/** Primer y último día que se piden. En el mes, con las semanas completas. */
function rangeOf(view: View, day: string) {
  if (view === 'semana') {
    const first = addDays(day, -weekdayOf(day))
    return { from: first, to: addDays(first, 6) }
  }
  const first = `${day.slice(0, 7)}-01`
  const last = addDays(`${addDays(first, 32).slice(0, 7)}-01`, -1)
  if (view === 'lista') return { from: first, to: last }
  return { from: addDays(first, -weekdayOf(first)), to: addDays(last, 6 - weekdayOf(last)) }
}

const move = (view: View, day: string, step: 1 | -1) =>
  view === 'semana' ? addDays(day, step * 7) : `${addDays(`${day.slice(0, 7)}-01`, step === 1 ? 32 : -1).slice(0, 7)}-01`

const pathOf = (view: View, day: string) => {
  const { from, to } = rangeOf(view, day)
  return `/calendar?from=${from}&to=${to}`
}

export function Calendar() {
  const navigate = useNavigate()
  const toast = useToast()
  const { run } = useAction()
  const { values, update } = useFilters(['vista', 'dia', 'estado', 'formato', 'campana'] as const)
  const view = (['semana', 'lista'].includes(values.vista) ? values.vista : 'mes') as View
  const now = today()
  const day = /^\d{4}-\d\d-\d\d$/.test(values.dia) ? values.dia : now
  const { from, to } = rangeOf(view, day)
  const path = pathOf(view, day)
  // Lo ya pedido se enseña al momento, y se vuelve a pedir por si cambió.
  const known = useRef(new Map<string, CalendarData>())
  const fetchInto = async (which: string) => {
    const result = await api<CalendarData>('GET', which)
    known.current.set(which, result)
    return result
  }
  const { data: loaded, error, reload } = useLoadBy(path, () => fetchInto(path))
  const data = known.current.get(path) ?? loaded

  // El periodo anterior y el siguiente se piden antes, para que entren con lo que tienen agendado.
  useEffect(() => {
    if (!loaded) return
    // Si falla no pasa nada: se pide otra vez al llegar.
    for (const step of [-1, 1] as const) fetchInto(pathOf(view, move(view, day, step))).catch(() => undefined)
  }, [loaded])

  const opened = useDialog<PostSummary>()
  const reading = useDialog<Planned>()
  const scheduling = useDialog<{ post: PostSummary; day?: string }>()

  // Otra persona puede mover algo mientras se mira.
  useEffect(() => {
    const look = () => document.visibilityState === 'visible' && void reload()
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [reload])

  const posts = (data?.posts ?? []).filter(
    (post) =>
      (!values.estado || post.status === values.estado) &&
      (!values.formato || post.format === values.formato) &&
      (!values.campana || post.campaignId === values.campana),
  )
  // Lo planeado que todavía no tiene una publicación con fecha.
  const planned = (data?.planned ?? []).filter(
    (item) =>
      !item.postDated &&
      item.day >= from &&
      item.day <= to &&
      (!values.estado || values.estado === PLANNED) &&
      (!values.formato || item.format === values.formato) &&
      !values.campana,
  )
  const count = [values.estado, values.formato, values.campana].filter(Boolean).length
  const filtering = count > 0
  const clear = filtering ? () => update({ estado: '', formato: '', campana: '' }) : undefined

  const when = (post: PostSummary) => post.publishedAt ?? post.scheduledAt!
  const entriesOf = (which: string): Entry[] =>
    [
      ...planned.filter((item) => item.day === which).map((item) => ({ at: momentAt(item.day, item.at ?? '00:00'), item })),
      ...posts.filter((post) => dayOf(when(post)) === which).map((post) => ({ at: when(post), post })),
    ].toSorted((a, b) => a.at.localeCompare(b.at))

  const done = (post: Post) => {
    toast({
      title: post.status === 'programada' ? 'Programada' : 'Fecha guardada',
      detail: post.scheduledAt ? showSlot(post.scheduledAt) : undefined,
    })
    void reload()
  }

  /** Cambia la fecha. Si hay algo que conviene saber, lo pregunta antes. */
  const place = (post: PostSummary, target: string, time: string) =>
    run('place', async () => {
      const result = await api<{ warnings: string[]; post?: Post }>('POST', `/posts/${post.id}/schedule`, {
        at: momentAt(target, time),
        confirm: false,
      })
      if (result.post) done(result.post)
      else scheduling.show({ post: { ...post, scheduledAt: momentAt(target, time) }, day: target })
    })

  const days = Array.from({ length: Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1 }, (_, i) => addDays(from, i))
  const inMonth = (iso: string) => dayOf(iso).startsWith(day.slice(0, 7))
  const counted = view === 'semana' ? posts : posts.filter((post) => inMonth(when(post)))
  const amount = (...status: string[]) => counted.filter((post) => status.includes(post.status)).length
  /** Lo que falta por preparar. Las historias se publican a mano. */
  const pending = planned.filter((item) => item.format !== 'historia' && (view === 'semana' || item.day.startsWith(day.slice(0, 7)))).length
  const title = view === 'semana' ? `Del ${showDay(from)} al ${showDay(to)}` : showMonth(day)

  return (
    <>
      <PageHeader
        title="Calendario"
        badge={
          view !== 'lista' && (
            <ul className={css.legend} aria-label="Color de cada formato">
              {plannedFormats.map(({ value }) => (
                <li key={value}>
                  <FormatBadge format={value} />
                </li>
              ))}
            </ul>
          )
        }
        tabs={
          <Segmented<View>
            label="Vista"
            value={view}
            onChange={(vista) => update({ vista: vista === 'mes' ? '' : vista })}
            options={[
              { value: 'mes', label: 'Mes', icon: CalendarDays },
              { value: 'semana', label: 'Semana', icon: Columns3 },
              { value: 'lista', label: 'Lista', icon: List },
            ]}
          />
        }
        action={
          <div className={css.row}>
            <ButtonLink to="/calendario/cargar" icon={FileUp}>
              Cargar calendario
            </ButtonLink>
            <ButtonLink to={newPostUrl()} variant="primary" icon={Plus}>
              Crear publicación
            </ButtonLink>
          </div>
        }
      />
      <div className={css.bar}>
        <div className={css.steps}>
          <IconButton size="sm" icon={ChevronLeft} label="Anterior" onClick={() => update({ dia: move(view, day, -1) })} />
          <IconButton size="sm" icon={ChevronRight} label="Siguiente" onClick={() => update({ dia: move(view, day, 1) })} />
        </div>
        <Button size="sm" onClick={() => update({ dia: '' })}>
          Hoy
        </Button>
        <h2 aria-live="polite">{title}</h2>
        {data && (counted.length > 0 || pending > 0) && (
          <Progress
            inline
            label={title}
            parts={[
              { label: 'Publicadas', value: amount('publicada'), tone: 'ok' },
              { label: 'Programadas', value: amount('programada'), tone: 'accent' },
              { label: 'Por terminar', value: amount('borrador', 'en_revision', 'aprobada'), tone: 'warn' },
              { label: 'Fallidas', value: amount('fallida'), tone: 'danger' },
              { label: 'Por preparar', value: pending, tone: 'neutral' },
            ]}
          />
        )}
        <Filters count={count} onClear={clear}>
          <FilterSelect label="Estado" all="Todos" icon={CircleDot} options={statuses} value={values.estado} onChange={(estado) => update({ estado })} />
          <FilterSelect label="Formato" all="Todos" icon={Image} options={plannedFormats} value={values.formato} onChange={(formato) => update({ formato })} />
          <CampaignFilter value={values.campana} onChange={(campana) => update({ campana })} />
        </Filters>
      </div>
      <LoadError error={error} retry={reload} />
      {view === 'lista' ? (
        <Table
          caption={`Publicaciones de ${title}`}
          noun={['en la lista', 'en la lista']}
          pageKey={`${path}${values.estado}${values.formato}${values.campana}`}
          loading={!data && !error}
          rows={days.flatMap(entriesOf)}
          getId={({ post, item }) => (post ?? item).id}
          rowLabel={({ post, item }) => (post ? post.name : item.title)}
          onOpen={({ post, item }) => (post ? opened.show(post) : reading.show(item))}
          columns={[
            { id: 'when', header: 'Día y hora', cell: ({ at, item }) => (item && !item.at ? `${showDay(item.day)}, sin hora` : showSlot(at)) },
            { id: 'name', header: 'Publicación', cell: ({ post, item }) => (post ? post.name : item.title) },
            {
              id: 'status',
              header: 'Estado',
              cell: ({ post, item }) =>
                post ? (
                  <StatusBadge status={post.status} />
                ) : (
                  <Badge icon={Lightbulb}>{plannedState(item)}</Badge>
                ),
            },
            {
              id: 'format',
              header: 'Formato',
              cell: ({ post, item }) => <FormatBadge format={(post ?? item).format} />,
            },
            { id: 'campaign', header: 'Campaña', cell: ({ post }) => post?.campaign ?? 'Ninguna' },
          ]}
          empty={
            <EmptyState icon={CalendarDays} title="No hay nada en este mes" action={<ButtonLink to={newPostUrl()}>Crear publicación</ButtonLink>}>
              Crea una publicación con fecha o carga un calendario.
            </EmptyState>
          }
        />
      ) : (
        <CalendarGrid
          caption={`Calendario: ${title}`}
          days={days}
          today={now}
          month={view === 'mes' ? day.slice(0, 7) : undefined}
          tall={view === 'semana'}
          loading={!data && !error}
          labels={Object.fromEntries((data?.holidays ?? []).map(({ day: which, label }) => [which, label]))}
          onAdd={(which) => void navigate(newPostUrl({ dia: which, campana: values.campana }))}
          onMove={(id, target) => {
            const post = posts.find((item) => item.id === id)
            if (post && dayOf(when(post)) !== target) void place(post, target, timeOf(when(post)))
          }}
          renderDay={(which) =>
            entriesOf(which).map(({ at, post, item }) =>
              item ? (
                <CalendarItem
                  key={item.id}
                  title={item.title}
                  time={`${item.code} ${item.at ? showTime(at) : plannedFormat(item.format).label}`}
                  kind={item.format}
                  icon={plannedFormat(item.format).icon}
                  status={plannedState(item)}
                  onOpen={() => reading.show(item)}
                />
              ) : (
                <CalendarItem
                  key={post.id}
                  title={post.name}
                  time={showTime(at)}
                  tone={postStatus[post.status].tone}
                  kind={post.format}
                  icon={postStatus[post.status].icon}
                  status={`${plannedFormat(post.format).label}, ${post.needsDecision ? 'atrasada, espera una decisión' : postStatus[post.status].label.toLowerCase()}`}
                  thumb={thumbUrl(post.thumb)}
                  dragId={post.status === 'publicada' ? undefined : post.id}
                  onOpen={() => opened.show(post)}
                />
              ),
            )
          }
        />
      )}
      {known.current.has(path) && !filtering && !posts.length && !planned.length && view !== 'lista' && (
        <Notice title="No hay nada en estas fechas" action={<ButtonLink size="sm" to="/calendario/cargar">Cargar calendario</ButtonLink>}>
          Sube el Excel con lo que piensas publicar, o crea una publicación.
        </Notice>
      )}

      {!!data?.campaigns.length && <Timeline campaigns={data.campaigns} from={from} days={days.length} />}

      {opened.value && (
        <PostModal
          key={`o${opened.key}`}
          post={opened.value}
          planned={data?.planned.find(({ postId }) => postId === opened.value!.id)}
          open={opened.open}
          onClose={opened.close}
          onChanged={() => void reload()}
          onSchedule={(post) => {
            opened.close()
            scheduling.show({ post })
          }}
        />
      )}
      {reading.value && (
        <PlannedModal
          key={`p${reading.key}`}
          item={reading.value}
          open={reading.open}
          onClose={reading.close}
        />
      )}
      {scheduling.value && (
        <ScheduleModal
          key={`s${scheduling.key}`}
          post={scheduling.value.post}
          day={scheduling.value.day}
          open={scheduling.open}
          onClose={scheduling.close}
          onDone={(post) => {
            scheduling.close()
            done(post)
          }}
        />
      )}
    </>
  )
}

/** Cuánto dura cada campaña dentro de lo que se ve. */
function Timeline({ campaigns, from, days }: { campaigns: Span[]; from: string; days: number }) {
  const at = (day: string) => (Date.parse(day) - Date.parse(from)) / 86_400_000
  return (
    <Panel icon={Megaphone} title="Campañas de este periodo">
      <ul className={css.timeline}>
        {campaigns.map(({ id, name, startsOn, endsOn, paused, closed }) => {
          const [start, end] = [Math.max(0, at(startsOn)), Math.min(days, at(endsOn) + 1)]
          return (
            <li key={id}>
              <span>
                <Link to={`/campanas/${id}`}>{name}</Link>
                <small>
                  Del {showDay(startsOn)} al {showDay(endsOn)}
                  {closed ? ', cerrada' : paused ? ', en pausa' : ''}
                </small>
              </span>
              <span className={css.track} aria-hidden>
                <span
                  data-off={closed || paused || undefined}
                  style={{ left: `${(start / days) * 100}%`, width: `${((end - start) / days) * 100}%` }}
                />
              </span>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}
