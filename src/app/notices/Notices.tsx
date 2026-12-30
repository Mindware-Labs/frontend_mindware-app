import {
  Bell,
  CalendarPlus,
  Camera,
  CheckCheck,
  CircleAlert,
  CircleCheck,
  Clock,
  Hourglass,
  Mail,
  Megaphone,
  MessageSquare,
  OctagonX,
  Play,
  ShieldAlert,
  Undo2,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Badge, Button, EmptyState, IconButton, Skeleton, Tags } from '../../ui'
import { cx } from '../../ui/cx'
import { api } from '../api'
import { showAgo } from '../dates'
import { useLoadBy } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { usePulse } from '../pulse'
import { useAction } from '../useAction'
import { useFilters } from '../useFilters'
import css from './Notices.module.css'

type Item = {
  id: string
  kind: string
  title: string
  body: string
  link: string
  createdAt: string
  readAt: string | null
  resolvedAt: string | null
  resolvedBy: string | null
}
type Page = { items: Item[]; more: boolean }

const icons: Record<string, typeof Bell> = {
  fallida: CircleAlert,
  atrasada: Clock,
  instagram: Camera,
  detenido: OctagonX,
  reanudado: Play,
  sin_aprobar: Clock,
  vencida: Clock,
  revision: Hourglass,
  devuelta: Undo2,
  comentario: MessageSquare,
  dias: CalendarPlus,
  campana: Megaphone,
  correo: Mail,
  seguridad: ShieldAlert,
}
const urgent = new Set(['fallida', 'atrasada', 'instagram', 'detenido', 'vencida'])

export function Notices() {
  const pulse = usePulse()
  const { running, run } = useAction()
  const { values, update } = useFilters(['ver'] as const)
  const unread = values.ver === 'nuevos'
  const base = `/notices${unread ? '?unread=true' : ''}`
  const { data, error, reload } = useLoadBy(base, () => api<Page>('GET', base))
  const [older, setOlder] = useState<{ base: string; page: Page }>()

  const extra = older?.base === base ? older.page : undefined
  const items = [...(data?.items ?? []), ...(extra?.items ?? [])]
  const more = (extra ?? data)?.more

  const refresh = async () => {
    setOlder(undefined)
    await Promise.all([reload(), pulse.refresh()])
  }
  const loadMore = () =>
    run('more', async () => {
      const page = await api<Page>('GET', `${base}${unread ? '&' : '?'}before=${items.at(-1)!.id}`)
      setOlder({ base, page: { items: [...(extra?.items ?? []), ...page.items], more: page.more } })
    })

  return (
    <>
      <PageHeader
        title="Avisos"
        summary={
          <Tags
            label="Qué avisos ver"
            value={unread ? 'nuevos' : 'todos'}
            onChange={(ver) => update({ ver: ver === 'todos' ? '' : ver })}
            options={[
              { value: 'todos', label: 'Todos' },
              { value: 'nuevos', label: 'Sin leer', count: pulse.unread },
            ]}
          />
        }
        action={
          <div className={css.row}>
            <Button
              icon={CheckCheck}
              disabled={!pulse.unread}
              loading={running === 'all'}
              onClick={() => void run('all', () => api('POST', '/notices/read').then(refresh), 'Todos marcados como leídos')}
            >
              Marcar todos como leídos
            </Button>
          </div>
        }
      />
      <LoadError error={error} retry={reload} />
      {!data && !error && <Skeleton height="16rem" />}
      {data && !items.length && (
        <EmptyState card icon={Bell} title={unread ? 'Ya leíste todo' : 'Todavía no hay avisos'}>
          Aquí verás lo que falle, lo que espere aprobación y lo planeado que siga sin publicación.
        </EmptyState>
      )}
      {items.length > 0 && (
        <ol className={css.list}>
          {items.map((item) => {
            const Icon = icons[item.kind] ?? Bell
            const open = !item.readAt
            return (
              <li key={item.id} data-unread={open || undefined}>
                <span className={cx(css.icon, urgent.has(item.kind) && !item.resolvedAt && css.urgent)} aria-hidden>
                  <Icon size={14} />
                </span>
                <div>
                  <Link
                    to={item.link}
                    onClick={() => {
                      if (open) void api('POST', `/notices/${item.id}/read`).then(pulse.refresh, () => {})
                    }}
                  >
                    {item.title}
                    {open && <span className="sr-only"> (sin leer)</span>}
                  </Link>
                  <p>{item.body}</p>
                  <span className={css.meta}>
                    {open && <span className={css.dot} aria-hidden />}
                    <time dateTime={item.createdAt}>{showAgo(item.createdAt)}</time>
                    {item.resolvedAt && (
                      <Badge tone="ok" icon={CircleCheck}>
                        Resuelto por {item.resolvedBy}
                      </Badge>
                    )}
                  </span>
                </div>
                {open && (
                  <IconButton
                    icon={CheckCheck}
                    size="xs"
                    label={`Marcar como leído: ${item.title}`}
                    onClick={() => void run(item.id, () => api('POST', `/notices/${item.id}/read`).then(refresh))}
                  />
                )}
              </li>
            )
          })}
        </ol>
      )}
      {more && (
        <div className={css.center}>
          <Button loading={running === 'more'} onClick={() => void loadMore()}>
            Ver más antiguos
          </Button>
        </div>
      )}
      {items.length > 0 && (
        <p className={css.meta}>
          Se conservan 90 días. En <Link to="/perfil">tu perfil</Link> eliges cuáles llegan también por correo.
        </p>
      )}
    </>
  )
}
