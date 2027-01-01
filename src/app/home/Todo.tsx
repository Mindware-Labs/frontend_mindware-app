import {
  CalendarClock,
  CalendarPlus,
  CalendarX,
  CircleCheck,
  FileUp,
  FolderUp,
  Hand,
  Hourglass,
  ListTodo,
  OctagonX,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Undo2,
  Unplug,
  type LucideIcon,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Badge, Button, ButtonLink, Panel, Thumb, useToast } from '../../ui'
import { api } from '../api'
import { addDays, showDay, showSlot } from '../dates'
import { useDialog } from '../hooks'
import { editPostUrl, newPostUrl, postUrl, thumbUrl, type PostSummary } from '../posts/post'
import { ScheduleModal } from '../posts/ScheduleModal'
import { usePulse } from '../pulse'
import { useAction } from '../useAction'
import css from './Home.module.css'
import type { Gap, HomeData } from './types'

/** Cuántas se ven sin desplegar. */
const SHOWN = 6
/** Con cuántos días se avisa de que se acaba el calendario. */
const SOON = 10

type Task = {
  id: string
  tone: 'danger' | 'warn' | 'accent'
  icon: LucideIcon
  title: string
  detail: ReactNode
  to?: string
  /** De una publicación se ve su miniatura en vez del icono. */
  post?: Pick<PostSummary, 'thumb' | 'format'> & { pieces?: number }
  action: ReactNode
}

export const gapUrl = ({ id, day, at, format, postId }: Gap) =>
  postId ? postUrl(postId) : newPostUrl({ dia: day, hora: at?.slice(0, 5), formato: format, plan: id })

/** Todo lo que espera a alguien, de lo que no puede esperar a lo que conviene adelantar. Cada cosa se resuelve con su botón. */
export function Todo({ data, reload }: { data: HomeData; reload: () => Promise<void> }) {
  const toast = useToast()
  const pulse = usePulse()
  const { running, run } = useAction()
  const scheduling = useDialog<PostSummary>()
  const [all, setAll] = useState(false)

  const redate = (post: PostSummary) => (
    <Button size="sm" icon={CalendarClock} onClick={() => scheduling.show(post)}>
      Cambiar fecha
    </Button>
  )
  const tasks = collect(data, {
    redate,
    retry: (post) => (
      <Button
        size="sm"
        icon={RotateCcw}
        loading={running === post.id}
        onClick={() => void run(post.id, () => api('POST', `/posts/${post.id}/retry`).then(reload), 'Saldrá en unos segundos')}
      >
        {post.status === 'fallida' ? 'Reintentar' : 'Publicarla ya'}
      </Button>
    ),
  })
  const urgent = tasks.filter(({ tone }) => tone === 'danger').length
  const shown = all ? tasks : tasks.slice(0, SHOWN)

  return (
    <>
      <Panel
        icon={ListTodo}
        title="Por hacer"
        action={
          tasks.length > 0 && (
            <div className={css.actions}>
              {urgent > 0 && <Badge tone="danger">{urgent === 1 ? '1 urgente' : `${urgent} urgentes`}</Badge>}
              {tasks.length > SHOWN && (
                <Button size="xs" aria-expanded={all} onClick={() => setAll(!all)}>
                  {all ? 'Ver menos' : `Ver las ${tasks.length}`}
                </Button>
              )}
            </div>
          )
        }
      >
        {tasks.length ? (
          <ul className={css.items}>
            {shown.map(({ id, tone, icon: Icon, title, detail, to, post, action }) => (
              <li key={id}>
                {post ? (
                  <Thumb src={thumbUrl(post.thumb)} video={post.format === 'reel'} pieces={post.pieces} />
                ) : (
                  <span className={css.mark} data-tone={tone} aria-hidden>
                    <Icon size={16} />
                  </span>
                )}
                <div>
                  <p className={css.title}>{to ? <Link to={to}>{title}</Link> : title}</p>
                  <p data-tone={post && tone}>{detail}</p>
                </div>
                <div className={css.actions}>{action}</div>
              </li>
            ))}
          </ul>
        ) : (
          <div className={css.calm}>
            <span aria-hidden>
              <CircleCheck size={18} />
            </span>
            <h4>Todo al día</h4>
            <p>Nada por corregir, aprobar ni crear para los próximos 7 días.</p>
          </div>
        )}
      </Panel>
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

/** En orden: lo que impide publicar, lo que falló o se pasó, lo que sale pronto, lo que espera una decisión y lo que falta preparar. */
function collect(
  data: HomeData,
  button: { redate: (post: PostSummary) => ReactNode; retry: (post: PostSummary) => ReactNode },
): Task[] {
  const { connection, failed, late, byHand, unapproved, review, mine, gaps, calendars, month, today } = data
  const tasks: Task[] = []
  const connectionLink = (label: string) => (
    <ButtonLink size="sm" to="/instagram">
      {label}
    </ButtonLink>
  )
  if (connection.stoppedAt) {
    tasks.push({
      id: 'detenidas',
      tone: 'danger',
      icon: OctagonX,
      title: 'Todas las publicaciones están detenidas',
      detail: 'Nada saldrá en Instagram hasta que alguien las reanude.',
      action: connectionLink('Ver la conexión'),
    })
  }
  if (!connection.connected) {
    const { scheduled } = month
    tasks.push({
      id: 'conexion',
      tone: scheduled ? 'danger' : 'warn',
      icon: Unplug,
      title: 'Instagram no está conectado',
      detail: scheduled
        ? `${scheduled === 1 ? 'La que está programada este mes no saldrá' : `Las ${scheduled} programadas de este mes no saldrán`} hasta conectarlo.`
        : 'Puedes crear, aprobar y programar, pero nada se publicará.',
      action: connectionLink('Conectar'),
    })
  } else if (connection.problem) {
    tasks.push({
      id: 'conexion',
      tone: connection.accessLost ? 'danger' : 'warn',
      icon: Unplug,
      title: connection.problem,
      detail: connection.problemAction,
      action: connectionLink('Ver la conexión'),
    })
  }

  const about = (post: PostSummary, tone: Task['tone'], detail: string, action: ReactNode): Task => ({
    id: post.id,
    tone,
    icon: CalendarClock,
    title: post.name,
    to: postUrl(post.id),
    post,
    detail: `${detail}${post.scheduledAt ? ` Su fecha: ${showSlot(post.scheduledAt)}` : ''}`,
    action,
  })
  for (const post of [...failed, ...late]) {
    tasks.push(
      about(
        post,
        'danger',
        post.failure ?? 'Se atrasó mientras las publicaciones estaban detenidas.',
        <>
          {button.redate(post)}
          {button.retry(post)}
        </>,
      ),
    )
  }
  for (const post of byHand) {
    tasks.push(
      about(
        post,
        'danger',
        'Te toca publicar esta historia desde Instagram.',
        <ButtonLink size="sm" icon={Hand} to={postUrl(post.id)}>
          Publicarla
        </ButtonLink>,
      ),
    )
  }
  const passed = (post: PostSummary) => new Date(post.scheduledAt!) < new Date()
  for (const post of unapproved.toSorted((a, b) => Number(passed(b)) - Number(passed(a)))) {
    const waiting = post.status === 'en_revision'
    tasks.push(
      about(
        post,
        'danger',
        passed(post)
          ? 'Su hora pasó sin que nadie la aprobara.'
          : waiting
            ? 'Sale en menos de 24 horas y falta aprobarla.'
            : 'Sale en menos de 24 horas y sigue en borrador.',
        waiting ? (
          <ButtonLink size="sm" icon={ShieldCheck} to={`/aprobaciones/${post.id}`}>
            Revisar
          </ButtonLink>
        ) : passed(post) ? (
          button.redate(post)
        ) : (
          <ButtonLink size="sm" icon={Pencil} to={editPostUrl(post.id)}>
            Terminarla
          </ButtonLink>
        ),
      ),
    )
  }

  const told = new Set(tasks.map(({ id }) => id))
  for (const draft of mine.filter(({ id, comment }) => comment && !told.has(id))) {
    tasks.push({
      id: draft.id,
      tone: 'warn',
      icon: Undo2,
      title: draft.name,
      to: postUrl(draft.id),
      post: draft,
      detail: `${draft.returnedBy} te la devolvió: ${draft.comment}`,
      action: (
        <ButtonLink size="sm" icon={Pencil} to={editPostUrl(draft.id)}>
          Corregirla
        </ButtonLink>
      ),
    })
  }
  // Las que corren prisa ya salieron arriba, una a una.
  const waiting = review - unapproved.filter(({ status }) => status === 'en_revision').length
  if (waiting > 0) {
    tasks.push({
      id: 'revision',
      tone: 'accent',
      icon: Hourglass,
      title: waiting === 1 ? '1 publicación espera aprobación' : `${waiting} publicaciones esperan aprobación`,
      detail: 'Al aprobarlas se decide qué día y a qué hora salen.',
      action: (
        <ButtonLink size="sm" icon={ShieldCheck} to="/aprobaciones">
          Revisar
        </ButtonLink>
      ),
    })
  }
  for (const { id, name, open } of calendars ?? []) {
    if (!open) continue
    tasks.push({
      id: `carga ${id}`,
      tone: 'warn',
      icon: FolderUp,
      title: `La carga de ${name.toLowerCase()} está sin guardar`,
      detail: `La empezó ${open.author}. Lo que subió todavía no está en las publicaciones.`,
      action: (
        <ButtonLink size="sm" to={`/carga/${open.id}`}>
          Seguir con ella
        </ButtonLink>
      ),
    })
  }
  const [gap] = gaps
  if (gap) {
    tasks.push({
      id: 'faltan',
      tone: 'accent',
      icon: CalendarPlus,
      title: gaps.length === 1 ? 'Falta 1 publicación de esta semana' : `Faltan ${gaps.length} publicaciones de esta semana`,
      detail: `${gaps.length === 1 ? '' : 'La primera: '}${gap.title}, ${showDay(gap.day)}`,
      action: (
        <ButtonLink size="sm" icon={gap.postId ? CalendarClock : CalendarPlus} to={gapUrl(gap)}>
          {gap.postId ? 'Ponerle fecha' : 'Crearla'}
        </ButtonLink>
      ),
    })
  }
  if (calendars) {
    const end = calendars.reduce((last, { endsOn }) => (endsOn > last ? endsOn : last), '')
    if (end < addDays(today, SOON)) {
      tasks.push({
        id: 'calendario',
        tone: 'accent',
        icon: CalendarX,
        title: end >= today ? 'El calendario se acaba pronto' : 'No hay un calendario en curso',
        detail: end >= today ? `Termina el ${showDay(end)} y no hay otro cargado.` : 'Carga el Excel del mes para ver qué falta cada semana.',
        action: (
          <ButtonLink size="sm" icon={FileUp} to="/calendario/cargar">
            Cargar calendario
          </ButtonLink>
        ),
      })
    }
  }
  const order = { danger: 0, warn: 1, accent: 2 }
  return tasks.sort((a, b) => order[a.tone] - order[b.tone])
}
