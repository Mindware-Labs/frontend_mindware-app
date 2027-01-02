import { ListOrdered, Lightbulb, NotebookText, PencilLine, Plus, Send } from 'lucide-react'
import { Button, ButtonLink, Details, KindBadge, Modal, Notice, Panel, TextDiff } from '../../ui'
import { formatOf, newPostUrl, postUrl, type Format } from '../posts/post'
import css from './Calendar.module.css'
import { showWhen, type Change, type Compared, type Planned } from './planned'

export function FormatBadge({ format }: { format: Format }) {
  const { label, icon } = formatOf(format)
  return <KindBadge kind={format} icon={icon} label={label} />
}

/** Cada dato que cambia, con lo que se quita y lo que se pone. */
export function ChangeList({ changes }: { changes: Change[] }) {
  const show = (label: string, value: string) => (label === 'Formato' && value ? formatOf(value as Format).label : value)
  return (
    <Details
      strong
      items={changes.map(({ label, before, after }) => ({
        label,
        value: <TextDiff before={show(label, before)} after={show(label, after)} />,
      }))}
    />
  )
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
          <Details strong items={item.details.map(({ label, value }) => ({ label, value: <span className={css.brief}>{value}</span> }))} />
        </Panel>
      )}
      {item.scenes.length > 0 && (
        <Panel icon={ListOrdered} title={scenes}>
          <ol className={css.scenes}>
            {item.scenes.map(({ moment, text, visual }, index) => (
              <li key={index}>
                <span>
                  <b>{index + 1}</b>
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
  [item.code, item.format && formatOf(item.format).label, showWhen(item)].filter(Boolean).join(', ')

/** Vistazo a lo planeado sin salir del calendario. */
export function PlannedModal({
  item,
  open,
  onClose,
}: {
  item: Planned
  open: boolean
  onClose: () => void
}) {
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
            <ButtonLink
              to={newPostUrl({ dia: item.day, hora: item.at?.slice(0, 5), formato: item.format, plan: item.id })}
              onClick={onClose}
              variant="primary"
              icon={Plus}
            >
              {item.format === 'historia' ? 'Crear historia' : 'Crear publicación'}
            </ButtonLink>
          )}
        </>
      }
    >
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
      {'changes' in item && (
        <div className={css.changes}>
          {item.meets.length > 0 && (
            <Notice tone="warn" title="Sale a la misma hora que otra">
              {item.meets.join(', ')}.
            </Notice>
          )}
          {item.changes.length > 0 && (
            <Panel icon={PencilLine} title="Qué cambia en el calendario">
              <ChangeList changes={item.changes} />
            </Panel>
          )}
          {item.note && <Notice title="Sobre su publicación">{item.note}</Notice>}
          {item.steps.length > 0 && (
            <Panel icon={Send} title="Qué cambia en su publicación">
              <ChangeList changes={item.steps} />
            </Panel>
          )}
        </div>
      )}
      <BriefView item={item} />
    </Modal>
  )
}
