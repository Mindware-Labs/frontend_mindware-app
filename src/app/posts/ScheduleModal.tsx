import { useState } from 'react'
import { Button, DateField, Modal, Notice, TimeField, today } from '../../ui'
import { api } from '../api'
import { dayOf, momentAt, showSlot, timeOf } from '../dates'
import { useSubmit } from '../hooks'
import { isByHand, type Post } from './post'
import css from './Posts.module.css'

type Target = Pick<Post, 'id' | 'name' | 'status' | 'scheduledAt' | 'format' | 'interaction'>

/** Pone o cambia la fecha. Si hay algo que conviene saber, lo dice antes de guardar. */
export function ScheduleModal({
  post,
  open,
  day: startDay,
  onClose,
  onDone,
}: {
  post: Target
  open: boolean
  /** Día al que se arrastró. */
  day?: string
  onClose: () => void
  onDone: (post: Post) => void
}) {
  const [day, setDay] = useState(startDay ?? (post.scheduledAt ? dayOf(post.scheduledAt) : ''))
  const [time, setTime] = useState(post.scheduledAt ? timeOf(post.scheduledAt) : '')
  const [warnings, setWarnings] = useState<string[]>([])
  const approved = post.status === 'aprobada' || post.status === 'programada'
  const verb = approved ? 'Programar' : 'Guardar fecha'

  const form = useSubmit(async () => {
    const at = momentAt(day, time)
    const result = await api<{ warnings: string[]; post?: Post }>('POST', `/posts/${post.id}/schedule`, {
      at,
      confirm: warnings.length > 0,
    })
    if (result.post) onDone(result.post)
    else setWarnings(result.warnings)
  })
  const edit = (set: (value: string) => void) => (value: string) => {
    set(value)
    setWarnings([])
  }

  return (
    <Modal
      eyebrow="Publicaciones"
      open={open}
      onClose={onClose}
      busy={form.busy}
      size="sm"
      title={post.scheduledAt ? 'Cambiar la fecha' : 'Poner fecha'}
      description={
        approved
          ? isByHand(post)
            ? `A esa hora te avisaremos para que publiques «${post.name}» desde Instagram. Sigue aprobada.`
            : `«${post.name}» saldrá sola a esa hora. Sigue aprobada.`
          : `«${post.name}» no saldrá hasta que alguien la apruebe.`
      }
    >
      <form className={css.form} onSubmit={form.submit} noValidate>
        <div className={css.pair}>
          <DateField label="Día" value={day} onChange={edit(setDay)} min={today()} error={form.of('at')} />
          <TimeField label="Hora" value={time} onChange={edit(setTime)} />
        </div>
        {day && time && <p className={css.muted}>{showSlot(momentAt(day, time))}, hora de República Dominicana.</p>}
        {warnings.length > 0 && (
          <Notice tone="warn" title={warnings.length === 1 ? warnings[0]! : 'Antes de seguir'}>
            {warnings.length > 1 && warnings.join(' ')}
          </Notice>
        )}
        {form.general && <Notice tone="danger" title={form.general} />}
        <div className={css.end}>
          <Button onClick={onClose} disabled={form.busy}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" loading={form.busy} disabled={!day || !time}>
            {warnings.length ? `${verb} de todos modos` : verb}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
