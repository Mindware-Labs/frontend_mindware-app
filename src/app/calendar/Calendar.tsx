import { CalendarCog, CalendarDays, CalendarOff, CalendarPlus, ChevronLeft, ChevronRight, Columns3, List, Plus } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  Badge,
  Button,
  ButtonLink,
  CalendarGrid,
  CalendarItem,
  ConfirmModal,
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
import { addDays, dayOf, momentAt, showDay, showLongDay, showMonth, showSlot, showTime, timeOf, weekdayOf } from '../dates'
import { useDialog, useLoadBy } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { formatName, newPostUrl, thumbUrl, type Post, type PostSummary } from '../posts/post'
import { CampaignFilter, FilterSelect, FormatFilter } from '../posts/PostFilters'
import { ScheduleModal } from '../posts/ScheduleModal'
import { useAction } from '../useAction'
import { useFilters } from '../useFilters'
import css from './Calendar.module.css'
import { GapModal, PostModal } from './DayModals'
import type { Slot } from './slots'
import { SkipModal } from './Plan'

type Span = { id: string; name: string; startsOn: string; endsOn: string; paused: boolean; closed: boolean }
type CalendarData = { posts: PostSummary[]; slots: Slot[]; skips: { day: string; reason: string }[]; campaigns: Span[] }
type View = 'mes' | 'semana' | 'lista'

const GAP = 'falta'
const statuses = [
  ...Object.entries(postStatus).map(([value, { label, icon }]) => ({ value, label, icon })),
  { value: GAP, label: 'Falta publicación', icon: CalendarPlus },
]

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

export function Calendar() {
  const navigate = useNavigate()
  const toast = useToast()
  const { run } = useAction()
  const { values, update } = useFilters(['vista', 'dia', 'estado', 'formato', 'campana'] as const)
  const view = (['semana', 'lista'].includes(values.vista) ? values.vista : 'mes') as View
  const now = today()
  const day = /^\d{4}-\d\d-\d\d$/.test(values.dia) ? values.dia : now
  const { from, to } = rangeOf(view, day)
  const path = `/calendar?from=${from}&to=${to}`
  const { data, error, reload } = useLoadBy(path, () => api<CalendarData>('GET', path))

  const opened = useDialog<PostSummary>()
  const gap = useDialog<Slot>()
  const scheduling = useDialog<{ post: PostSummary; day?: string }>()
  const skipping = useDialog<string>()
  const restoring = useDialog<string>()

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
  const gaps = (data?.slots ?? []).filter(
    (slot) =>
      slot.state === 'falta' &&
      (!values.estado || values.estado === GAP) &&
      (!values.formato || slot.format === values.formato) &&
      (!values.campana || slot.campaignId === values.campana),
  )
  const filtering = !!(values.estado || values.formato || values.campana)
  const clear = filtering ? () => update({ estado: '', formato: '', campana: '' }) : undefined

  const when = (post: PostSummary) => post.publishedAt ?? post.scheduledAt!
  const entriesOf = (which: string) =>
    [
      ...posts.filter((post) => dayOf(when(post)) === which).map((post) => ({ at: when(post), post, slot: undefined })),
      ...gaps.filter((slot) => slot.day === which).map((slot) => ({ at: slot.at, post: undefined, slot })),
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
  const count = (...status: string[]) => counted.filter((post) => status.includes(post.status)).length
  const missing = view === 'semana' ? gaps.length : gaps.filter(({ at }) => inMonth(at)).length
  const title = view === 'semana' ? `Del ${showDay(from)} al ${showDay(to)}` : showMonth(day)

  return (
    <>
      <PageHeader
        title="Calendario"
        action={
          <div className={css.row}>
            <ButtonLink to="/calendario/plan" icon={CalendarCog}>
              Plan de publicación
            </ButtonLink>
            <ButtonLink to={newPostUrl()} variant="primary" icon={Plus}>
              Crear publicación
            </ButtonLink>
          </div>
        }
      />
      <div className={css.bar} data-wide>
        <div className={css.row}>
          <IconButton icon={ChevronLeft} label="Anterior" onClick={() => update({ dia: move(view, day, -1) })} />
          <IconButton icon={ChevronRight} label="Siguiente" onClick={() => update({ dia: move(view, day, 1) })} />
          <h2 aria-live="polite">{title}</h2>
          <Button size="sm" onClick={() => update({ dia: '' })}>
            Hoy
          </Button>
        </div>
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
      </div>
      <Filters onClear={clear}>
        <FilterSelect label="Estado" all="Todos" options={statuses} value={values.estado} onChange={(estado) => update({ estado })} />
        <FormatFilter value={values.formato} onChange={(formato) => update({ formato })} />
        <CampaignFilter value={values.campana} onChange={(campana) => update({ campana })} />
      </Filters>
      <LoadError error={error} retry={reload} />
      {data && (counted.length > 0 || missing > 0) && (
        <Progress
          label={title}
          parts={[
            { label: 'Publicadas', value: count('publicada'), tone: 'ok' },
            { label: 'Programadas', value: count('programada'), tone: 'accent' },
            { label: 'Por terminar', value: count('borrador', 'en_revision', 'aprobada'), tone: 'warn' },
            { label: 'Fallidas', value: count('fallida'), tone: 'danger' },
            { label: 'Días sin publicación', value: missing, tone: 'neutral' },
          ]}
        />
      )}

      {view === 'lista' ? (
        <Table
          caption={`Publicaciones de ${title}`}
          loading={!data && !error}
          rows={days.flatMap(entriesOf)}
          getId={({ post, slot }) => post?.id ?? `${slot!.at}-${slot!.campaignId}`}
          rowLabel={({ post, slot }) => post?.name ?? `Falta publicación el ${showLongDay(slot!.day)}`}
          onOpen={({ post, slot }) => (post ? opened.show(post) : gap.show(slot!))}
          columns={[
            { id: 'when', header: 'Día y hora', cell: ({ at }) => showSlot(at) },
            { id: 'name', header: 'Publicación', cell: ({ post, slot }) => post?.name ?? (slot!.topic || 'Sin tema') },
            {
              id: 'status',
              header: 'Estado',
              cell: ({ post }) => (post ? <StatusBadge status={post.status} /> : <Badge icon={CalendarPlus}>Falta publicación</Badge>),
            },
            {
              id: 'format',
              header: 'Formato',
              cell: ({ post, slot }) => (post ? formatName(post.format) : slot!.format ? formatName(slot!.format) : 'Cualquiera'),
            },
            { id: 'campaign', header: 'Campaña', cell: ({ post, slot }) => post?.campaign ?? slot?.campaign ?? 'Ninguna' },
          ]}
          empty={
            <EmptyState icon={CalendarDays} title="No hay nada en este mes" action={<ButtonLink to={newPostUrl()}>Crear publicación</ButtonLink>}>
              Crea una publicación con fecha o define los días del plan.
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
          onAdd={(which) => void navigate(newPostUrl({ dia: which, campana: values.campana }))}
          onMove={(id, target) => {
            const post = posts.find((item) => item.id === id)
            if (post && dayOf(when(post)) !== target) void place(post, target, timeOf(when(post)))
          }}
          renderDay={(which) => {
            const skip = data?.skips.find((item) => item.day === which)
            return (
              <>
                {skip && (
                  <CalendarItem
                    empty
                    tone="neutral"
                    icon={CalendarOff}
                    title={skip.reason || 'Día saltado'}
                    status="el plan no pide publicación"
                    onOpen={() => restoring.show(which)}
                  />
                )}
                {entriesOf(which).map(({ at, post, slot }) =>
                  post ? (
                    <CalendarItem
                      key={post.id}
                      title={post.name}
                      time={showTime(at)}
                      tone={postStatus[post.status].tone}
                      icon={postStatus[post.status].icon}
                      status={post.needsDecision ? 'Atrasada, espera una decisión' : postStatus[post.status].label}
                      thumb={thumbUrl(post.thumb)}
                      dragId={post.status === 'publicada' ? undefined : post.id}
                      onOpen={() => opened.show(post)}
                    />
                  ) : (
                    <CalendarItem
                      key={`${slot.at}-${slot.campaignId}`}
                      empty
                      title={slot.campaign ? `Falta: ${slot.campaign}` : 'Falta publicación'}
                      time={showTime(at)}
                      tone="neutral"
                      icon={CalendarPlus}
                      status={slot.topic || 'Falta publicación'}
                      onOpen={() => gap.show(slot)}
                    />
                  ),
                )}
              </>
            )
          }}
        />
      )}
      {data && !data.slots.length && !filtering && !posts.length && view !== 'lista' && (
        <Notice title="Todavía no hay días de publicación" action={<ButtonLink size="sm" to="/calendario/plan">Definir el plan</ButtonLink>}>
          Elige qué días y a qué hora se publica cada semana, y aquí verás los que faltan por llenar.
        </Notice>
      )}

      {!!data?.campaigns.length && <Timeline campaigns={data.campaigns} from={from} days={days.length} />}

      {opened.value && (
        <PostModal
          key={`o${opened.key}`}
          post={opened.value}
          open={opened.open}
          onClose={opened.close}
          onChanged={() => void reload()}
          onSchedule={(post) => {
            opened.close()
            scheduling.show({ post })
          }}
        />
      )}
      {gap.value && (
        <GapModal
          key={`g${gap.key}`}
          slot={gap.value}
          open={gap.open}
          onClose={gap.close}
          onSkip={(which) => {
            gap.close()
            skipping.show(which)
          }}
          onAssign={async (post, slot) => {
            gap.close()
            await place(post, slot.day, timeOf(slot.at))
          }}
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
      <SkipModal
        key={`k${skipping.key}`}
        day={skipping.value}
        open={skipping.open}
        onClose={skipping.close}
        onDone={() => {
          skipping.close()
          void reload()
        }}
      />
      <RestoreDay key={`r${restoring.key}`} day={restoring.value} open={restoring.open} onClose={restoring.close} onDone={reload} />
    </>
  )
}

function RestoreDay({ day, open, onClose, onDone }: { day?: string; open: boolean; onClose: () => void; onDone: () => Promise<void> }) {
  const { running, run } = useAction()
  return (
    <ConfirmModal
      open={open}
      onClose={onClose}
      busy={running !== undefined}
      title="¿Recuperar este día?"
      description={day && `El plan volverá a pedir publicación el ${showLongDay(day)}.`}
      confirmLabel="Recuperar día"
      onConfirm={() =>
        void run('restore', () => api('DELETE', `/plan/skips/${day}`).then(onDone), 'Día recuperado').then((ok) => ok && onClose())
      }
    />
  )
}

/** Cuánto dura cada campaña dentro de lo que se ve. */
function Timeline({ campaigns, from, days }: { campaigns: Span[]; from: string; days: number }) {
  const at = (day: string) => (Date.parse(day) - Date.parse(from)) / 86_400_000
  return (
    <Panel title="Campañas de este periodo">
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
