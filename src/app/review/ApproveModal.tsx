import { CalendarClock, Zap } from 'lucide-react'
import { useId, useState } from 'react'
import { Button, ChoiceCards, DateField, Modal, Notice, TimeField, today } from '../../ui'
import { api, ApiError } from '../api'
import { dayOf, momentAt, showSlot, timeOf } from '../dates'
import { isByHand, type Outcome, type Post } from '../posts/post'
import posts from '../posts/Posts.module.css'

type When = 'fecha' | 'ahora'
/** Algo que conviene saber antes de seguir. El segundo clic lo acepta. */
type Doubt = { kind: 'fecha' | 'repetida'; texts: string[] }

/** Aprobar es decidir cuándo sale: un día y una hora, o ahora mismo. */
export function ApproveModal({
  post,
  username,
  open,
  onClose,
  onDone,
}: {
  post: Post
  username: string
  open: boolean
  onClose: () => void
  /** Con `at`, sale ese día; sin ella, ahora. */
  onDone: (at?: string) => void
}) {
  const form = useId()
  // Una fecha que ya pasó no sirve: hay que elegir otra.
  const kept = post.scheduledAt && new Date(post.scheduledAt) > new Date() ? post.scheduledAt : null
  const [when, setWhen] = useState<When>('fecha')
  const [day, setDay] = useState(kept ? dayOf(kept) : '')
  const [time, setTime] = useState(kept ? timeOf(kept) : '')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<ApiError>()
  const [refused, setRefused] = useState<string>()
  const [doubt, setDoubt] = useState<Doubt>()
  // Lo que ya se aceptó, para no volver a preguntarlo.
  const [accepted, setAccepted] = useState<Doubt['kind'][]>([])

  const now = when === 'ahora'
  const byHand = isByHand(post)
  const ready = now || (day && time)
  const edit =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value)
      setProblem(undefined)
      setRefused(undefined)
      setDoubt(undefined)
      setAccepted([])
    }

  const publish = async (repeat: boolean) => {
    try {
      await api('POST', `/posts/${post.id}/publish`, { version: post.version, repeat })
      onDone()
    } catch (error) {
      if (!(error instanceof ApiError) || error.field !== 'repeat') throw error
      setDoubt({ kind: 'repetida', texts: [error.message] })
    }
  }

  const approve = async (known: Doubt['kind'][]) => {
    const at = momentAt(day, time)
    const saved = await api<{ warnings: string[]; post?: Post }>('POST', `/posts/${post.id}/schedule`, {
      at,
      confirm: known.includes('fecha'),
    })
    if (!saved.post) return setDoubt({ kind: 'fecha', texts: saved.warnings })
    const [outcome] = await api<Outcome[]>('POST', '/posts/approve', {
      items: [{ id: post.id, version: post.version }],
      repeat: known.includes('repetida'),
    })
    if (outcome!.ok) onDone(at)
    else if (outcome!.repeated) setDoubt({ kind: 'repetida', texts: [outcome!.message!] })
    else setRefused(outcome!.message)
  }

  const submit = async () => {
    if (busy || !ready) return
    const known = doubt ? [...accepted, doubt.kind] : accepted
    setAccepted(known)
    setDoubt(undefined)
    setProblem(undefined)
    setRefused(undefined)
    setBusy(true)
    try {
      await (now ? publish(known.includes('repetida')) : approve(known))
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      setProblem(error)
    } finally {
      setBusy(false)
    }
  }

  const inDate = problem?.field === 'at' ? problem.message : undefined
  const verb = now ? (byHand ? 'Aprobar' : 'Aprobar y publicar') : 'Aprobar y programar'
  return (
    <Modal
      eyebrow="Aprobaciones"
      size="ml"
      open={open}
      onClose={onClose}
      busy={busy}
      title="¿Cuándo sale?"
      description={`Para aprobar «${post.name}» hay que ponerle día y hora, o publicarla ahora.`}
      footnote={!ready && `Falta ${!day && !time ? 'el día y la hora' : day ? 'la hora' : 'el día'}.`}
      footer={
        <>
          <Button disabled={busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form={form} variant="primary" icon={now ? Zap : CalendarClock} loading={busy} disabled={!ready}>
            {doubt ? `${verb} de todos modos` : verb}
          </Button>
        </>
      }
    >
      <form
        id={form}
        className={posts.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <ChoiceCards<When>
          label="Cuándo sale"
          value={when}
          onChange={edit(setWhen)}
          options={[
            { value: 'fecha', label: 'En un día y una hora', detail: byHand ? 'A esa hora avisamos para publicarla.' : 'Queda programada y sale sola.', icon: CalendarClock },
            { value: 'ahora', label: 'Ahora mismo', detail: byHand ? 'Queda lista para publicarla.' : 'Sale en unos segundos.', icon: Zap },
          ]}
        />
        {now ? (
          <p className={posts.muted}>
            {byHand
              ? `Lleva una encuesta, una pregunta o un enlace: la publica una persona desde Instagram, en @${username}.`
              : `Se publica en @${username}. Desde aquí no se puede borrar de Instagram.`}
          </p>
        ) : (
          <>
            <div className={posts.pair}>
              <DateField label="Día" value={day} onChange={edit(setDay)} min={today()} error={inDate} />
              <TimeField label="Hora" value={time} onChange={edit(setTime)} />
            </div>
            {day && time && <p className={posts.muted}>{showSlot(momentAt(day, time))}, hora de República Dominicana.</p>}
          </>
        )}
        {doubt && (
          <Notice tone="warn" title={doubt.texts.length === 1 ? doubt.texts[0]! : 'Antes de seguir'}>
            {doubt.texts.length > 1 && doubt.texts.join(' ')}
          </Notice>
        )}
        {(refused || (problem && !inDate)) && <Notice tone="danger" title={refused ?? problem!.message} />}
      </form>
    </Modal>
  )
}
