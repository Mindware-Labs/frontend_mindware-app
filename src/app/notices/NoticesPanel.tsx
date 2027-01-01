import { Bell, Check, CheckCheck, Circle, Settings2, Trash2 } from 'lucide-react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router'
import { Button, ConfirmModal, IconButton, Skeleton, Tags, today } from '../../ui'
import { addDays, dayOf, showAgo, showMoment } from '../dates'
import { useDialog } from '../hooks'
import { kindOf } from './kinds'
import css from './Notices.module.css'
import { useNotices, type Item } from './useNotices'

function groupOf({ createdAt }: Item) {
  const day = dayOf(createdAt)
  const now = today()
  if (day >= now) return 'Hoy'
  if (day === addDays(now, -1)) return 'Ayer'
  return day > addDays(now, -7) ? 'Esta semana' : 'Anteriores'
}

/** Lo que abre la campana: como en Plastifar, agrupado por día y con sus acciones al señalar cada fila. */
export function NoticesPanel({ open, close }: { open: boolean; close: () => void }) {
  'use no memo' // Lee el reloj: tiene que calcularse otra vez en cada pintada.
  const navigate = useNavigate()
  const notices = useNotices(open)
  const clearing = useDialog<true>()
  const { items, unread, onlyNew, error, loading } = notices

  const groups: { title: string; items: Item[] }[] = []
  for (const item of items ?? []) {
    const title = groupOf(item)
    const last = groups.at(-1)
    if (last?.title === title) last.items.push(item)
    else groups.push({ title, items: [item] })
  }

  return (
    <>
      <header className={css.head}>
        <h2>Notificaciones</h2>
        <div>
          <IconButton
            size="sm"
            icon={Trash2}
            label="Vaciar"
            disabled={!items?.length}
            onClick={() => {
              close()
              clearing.show(true)
            }}
          />
          <IconButton size="sm" icon={CheckCheck} label="Marcar todo como leído" disabled={!unread} onClick={notices.markAll} />
          <IconButton
            size="sm"
            icon={Settings2}
            label="Elegir cuáles llegan por correo"
            onClick={() => {
              close()
              void navigate('/perfil')
            }}
          />
        </div>
        <Tags
          label="Qué notificaciones ver"
          value={onlyNew ? 'nuevas' : 'todas'}
          onChange={(value) => notices.setOnlyNew(value === 'nuevas')}
          options={[
            { value: 'todas', label: 'Todas' },
            { value: 'nuevas', label: 'Sin leer', count: unread },
          ]}
        />
      </header>
      <div className={css.scroll} aria-busy={loading || undefined}>
        {error ? (
          <div className={css.empty}>
            <p>{error.message}</p>
            <Button size="sm" onClick={notices.reload}>
              Reintentar
            </Button>
          </div>
        ) : !items ? (
          <div className={css.waiting}>
            <Skeleton height="2.5rem" />
            <Skeleton height="2.5rem" />
            <Skeleton height="2.5rem" />
          </div>
        ) : !items.length ? (
          <div className={css.empty}>
            <span aria-hidden>{onlyNew ? <CheckCheck size={16} /> : <Bell size={16} />}</span>
            <h3>{onlyNew ? 'Estás al día' : 'Aún no tienes notificaciones'}</h3>
            <p>
              {onlyNew
                ? 'No hay nada pendiente de leer.'
                : 'Aquí verás lo que falle, lo que espere aprobación, los comentarios y lo planeado que siga sin publicación.'}
            </p>
          </div>
        ) : (
          groups.map(({ title, items: group }) => (
            <section key={title} aria-label={title}>
              <h3>{title}</h3>
              <ul>
                {group.map((item) => (
                  <Row
                    key={item.id}
                    item={item}
                    onOpen={() => {
                      if (!item.readAt) notices.mark(item, true)
                      close()
                    }}
                    onMark={() => notices.mark(item, !item.readAt)}
                    onRemove={() => notices.remove(item)}
                  />
                ))}
              </ul>
            </section>
          ))
        )}
        {!error && notices.more && (
          <div className={css.more}>
            <Button size="sm" variant="ghost" loading={loading} onClick={notices.loadMore}>
              Ver anteriores
            </Button>
          </div>
        )}
      </div>
      {/* Fuera del panel: al cerrarse se llevaría también la pregunta. */}
      {createPortal(
        <ConfirmModal
          eyebrow="Notificaciones"
          open={clearing.open}
          onClose={clearing.close}
          title="¿Vaciar tus notificaciones?"
          description="Se borrarán todas, también las que no has leído. Solo las tuyas: el resto del equipo conserva las suyas."
          confirmLabel="Vaciar"
          onConfirm={() => {
            clearing.close()
            void notices.clear()
          }}
        />,
        document.body,
      )}
    </>
  )
}

function Row({ item, onOpen, onMark, onRemove }: { item: Item; onOpen: () => void; onMark: () => void; onRemove: () => void }) {
  const { icon: Icon, tone, module } = kindOf(item.kind)
  const fresh = !item.readAt
  return (
    <li data-unread={fresh || undefined}>
      <Link to={item.link} onClick={onOpen}>
        <span className={css.icon} data-tone={item.resolvedAt ? 'neutral' : tone} aria-hidden>
          <Icon size={14} />
        </span>
        <span className={css.text}>
          <strong>
            {item.title}
            {fresh && <span className="sr-only"> (sin leer)</span>}
          </strong>
          <span>{item.body}</span>
          <small>
            {item.resolvedAt ? `Resuelto por ${item.resolvedBy}` : module}
            <time dateTime={item.createdAt} title={showMoment(item.createdAt)}>
              {showAgo(item.createdAt)}
            </time>
          </small>
        </span>
      </Link>
      <div className={css.actions}>
        <IconButton size="xs" icon={fresh ? Check : Circle} label={fresh ? 'Marcar como leída' : 'Marcar como no leída'} onClick={onMark} />
        <IconButton size="xs" icon={Trash2} label="Eliminar" onClick={onRemove} />
      </div>
    </li>
  )
}
