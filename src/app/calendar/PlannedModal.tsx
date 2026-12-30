import { ListOrdered, Lightbulb, NotebookText, Plus } from 'lucide-react'
import { Button, ButtonLink, Details, KindBadge, Modal, Notice, Panel } from '../../ui'
import { newPostUrl, postUrl } from '../posts/post'
import css from './Calendar.module.css'
import { plannedFormat, showWhen, type Compared, type Planned, type PlannedFormat } from './planned'

export function FormatBadge({ format }: { format: PlannedFormat }) {
  const { label, icon } = plannedFormat(format)
  return <KindBadge kind={format} icon={icon} label={label} />
}

/** Lo que se estipuló para una publicación: el concepto, sus datos y sus láminas. */
export function BriefView({ item }: { item: Planned | Compared }) {
  const scenes = item.format === 'reel' ? 'Escenas' : 'Láminas'
  return (
    <div className={css.form}>
      <Panel icon={Lightbulb} title="Concepto">
        <p className={css.brief}>{item.concept || 'El calendario no dice cuál es.'}</p>
      </Panel>
      {item.details.length > 0 && (
        <Panel icon={NotebookText} title="Detalles">
          <Details items={item.details.map(({ label, value }) => ({ label, value: <span className={css.brief}>{value}</span> }))} />
        </Panel>
      )}
      {item.scenes.length > 0 && (
        <Panel icon={ListOrdered} title={scenes}>
          <ol className={css.scenes}>
            {item.scenes.map(({ moment, text, visual }, index) => (
              <li key={index}>
                <span>
                  {index + 1}
                  {moment && <small>{moment}</small>}
                </span>
                <div>
                  {text && <strong>{text}</strong>}
                  {visual && <p>{visual}</p>}
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      )}
    </div>
  )
}

const about = (item: Planned | Compared) =>
  [item.code, item.format && plannedFormat(item.format).label, showWhen(item)].filter(Boolean).join(', ')

/** Vistazo a lo planeado sin salir del calendario. */
export function PlannedModal({
  item,
  time,
  open,
  onClose,
}: {
  item: Planned
  /** Hora del plan para ese día, si el calendario no dice una. */
  time?: string
  open: boolean
  onClose: () => void
}) {
  const story = item.format === 'historia'
  return (
    <Modal
      eyebrow={`Calendario de ${item.calendar.toLowerCase()}`}
      open={open}
      onClose={onClose}
      size="lg"
      title={item.title}
      description={about(item)}
      footer={
        <>
          <Button onClick={onClose}>Cerrar</Button>
          {item.postId ? (
            <ButtonLink to={postUrl(item.postId)} variant="primary">
              Abrir publicación
            </ButtonLink>
          ) : (
            !story && (
              <ButtonLink
                to={newPostUrl({ dia: item.day, hora: item.at?.slice(0, 5) ?? time, formato: item.format, plan: item.id })}
                onClick={onClose}
                variant="primary"
                icon={Plus}
              >
                Crear publicación
              </ButtonLink>
            )
          )}
        </>
      }
    >
      {story && <Notice title="Las historias se publican a mano">La app todavía no las envía a Instagram.</Notice>}
      <BriefView item={item} />
    </Modal>
  )
}

/** Lo mismo, solo para leer: una fila del Excel antes de guardarla, o lo planeado de una publicación que ya existe. */
export function BriefModal({ item, open, onClose }: { item: Planned | Compared; open: boolean; onClose: () => void }) {
  const problems = 'problems' in item ? item.problems : []
  return (
    <Modal
      eyebrow="Calendario"
      open={open}
      onClose={onClose}
      size="lg"
      title={item.title || item.code || 'Fila sin título'}
      description={about(item)}
      footer={<Button onClick={onClose}>Cerrar</Button>}
    >
      {problems.length > 0 && (
        <Notice tone="danger" title="Esta fila no se puede cargar">
          {problems.join(' ')}
        </Notice>
      )}
      <BriefView item={item} />
    </Modal>
  )
}
