import { CalendarDays, ListTree, Megaphone } from 'lucide-react'
import { useId, useState } from 'react'
import { Button, ChoiceCards, DateField, Modal, Notice, Panel, SelectField, TextArea, TextField, useToast } from '../../ui'
import { api } from '../api'
import type { Rule } from '../calendar/slots'
import { RulesEditor } from '../calendar/RulesEditor'
import { useLoad, useSubmit } from '../hooks'
import { LoadError } from '../LoadError'
import { usePeople, type PostSummary } from '../posts/post'
import { PostName, showWhen } from '../posts/PostName'
import review from '../review/Review.module.css'
import { useAction } from '../useAction'
import { useDiscard } from '../useDiscard'
import type { Campaign } from './campaign'
import css from './Campaigns.module.css'

type Loaded = { campaign: Campaign; slots: Rule[] }
const NOBODY = 'nadie'

type Window = { open: boolean; onClose: () => void }

/** Crear, editar, o crear a partir de otra, en un modal. */
export function CampaignForm({ id, from, open, onClose }: Window & { id?: string; from?: string }) {
  const source = id ?? from
  const { data, error, reload } = useLoad(async () => (source ? api<Loaded>('GET', `/campaigns/${source}`) : null))
  if (error) {
    return (
      <Modal eyebrow="Campañas" open={open} onClose={onClose} title={id ? 'Editar campaña' : 'Campaña nueva'} footer={<Button onClick={onClose}>Cerrar</Button>}>
        <LoadError error={error} retry={reload} />
      </Modal>
    )
  }
  return data === undefined ? null : <Fields id={id} source={data ?? undefined} open={open} onClose={onClose} />
}

type Outside = 'keep' | 'undate' | 'release'

function Fields({ id, source, open, onClose }: Window & { id?: string; source?: Loaded }) {
  const formId = useId()
  const toast = useToast()
  const people = usePeople()
  const { running, run } = useAction()
  const from = source?.campaign
  const [first] = useState({
    name: from ? (id ? from.name : `${from.name} (copia)`) : '',
    goal: from?.goal ?? '',
    // Al duplicar se copia la estructura, no las fechas.
    startsOn: (id && from?.startsOn) || '',
    endsOn: (id && from?.endsOn) || '',
    ownerId: from?.ownerId ?? null,
    link: from?.link ?? '',
    message: from?.message ?? '',
    notes: from?.notes ?? '',
    target: from?.target ? String(from.target) : '',
  })
  const [firstSlots] = useState<Rule[]>(source?.slots ?? [])
  const [values, setValues] = useState(first)
  const [slots, setSlots] = useState(firstSlots)
  const [left, setLeft] = useState<PostSummary[]>([])
  const [choice, setChoice] = useState<Outside>('keep')
  const set = (part: Partial<typeof values>) => setValues((now) => ({ ...now, ...part }))
  const text = (key: 'name' | 'goal' | 'link' | 'message' | 'notes' | 'target') => ({
    value: values[key],
    onChange: (event: { target: { value: string } }) => set({ [key]: event.target.value }),
    error: form.of(key),
  })

  const save = async (outside?: Outside) => {
    const body = { ...values, target: values.target ? Number(values.target) : null, slots, outside }
    if (id) {
      const result = await api<{ outside: PostSummary[] }>('PUT', `/campaigns/${id}`, body)
      if (result.outside.length) return setLeft(result.outside)
      toast({ title: 'Campaña guardada' })
    } else {
      await api('POST', '/campaigns', body)
      toast({ title: 'Campaña creada' })
    }
    onClose()
  }
  const form = useSubmit(() => save())
  const missing = [
    !values.name.trim() && 'el nombre',
    !values.goal.trim() && 'el objetivo',
    !(values.startsOn && values.endsOn) && 'las fechas',
    !slots.every(({ at }) => at) && 'la hora de un día',
  ].filter((text) => text !== false)
  const changed = JSON.stringify([values, slots]) !== JSON.stringify([first, firstSlots])
  const { leave, question } = useDiscard(changed, onClose, 'Campañas')

  return (
    <>
      <Modal
        eyebrow="Campañas"
        size="lg"
        open={open}
        onClose={leave}
        busy={form.busy}
        title={id ? `Editar ${from!.name}` : from ? `Duplicar ${from.name}` : 'Campaña nueva'}
        description={
          id ? undefined : from ? 'Copia sus datos y sus días, sin las fechas ni las publicaciones.' : 'Agrupa publicaciones con un mismo objetivo y unas fechas.'
        }
        footnote={missing.length > 0 && `Falta ${new Intl.ListFormat('es').format(missing)}.`}
        footer={
          <>
            <Button disabled={form.busy} onClick={leave}>
              Cancelar
            </Button>
            <Button type="submit" form={formId} variant="primary" loading={form.busy} disabled={missing.length > 0 || (!!id && !changed)}>
              {id ? 'Guardar cambios' : 'Crear campaña'}
            </Button>
          </>
        }
      >
        <form id={formId} className={css.page} onSubmit={form.submit} noValidate>
          {form.general && <Notice tone="danger" title={form.general} />}
          <Panel icon={Megaphone} title="Lo principal">
            <div className={css.form}>
              <TextField label="Nombre" maxLength={80} {...text('name')} />
              <TextArea label="Objetivo" hint="Qué quieres lograr con ella." rows={2} {...text('goal')} />
              <div className={css.pair}>
                <DateField label="Empieza" value={values.startsOn} onChange={(startsOn) => set({ startsOn })} error={form.of('startsOn')} />
                <DateField
                  label="Termina"
                  value={values.endsOn}
                  min={values.startsOn || undefined}
                  onChange={(endsOn) => set({ endsOn })}
                  error={form.of('endsOn')}
                />
              </div>
            </div>
          </Panel>
          <Panel icon={ListTree} title="Más detalles">
            <div className={css.form}>
              <div className={css.pair}>
                <SelectField
                  label="Responsable"
                  value={values.ownerId ?? NOBODY}
                  options={[{ value: NOBODY, label: 'Nadie' }, ...people.map((person) => ({ value: person.id, label: person.name }))]}
                  onChange={(owner) => set({ ownerId: owner === NOBODY ? null : owner })}
                  error={form.of('ownerId')}
                />
                <TextField label="Meta de publicaciones" optional type="number" min={1} max={1000} {...text('target')} />
              </div>
              <TextField label="Enlace" optional type="url" placeholder="https://" {...text('link')} />
              <TextArea label="Mensaje principal" optional rows={2} {...text('message')} />
              <TextArea label="Notas" optional rows={3} {...text('notes')} />
            </div>
          </Panel>
          <Panel icon={CalendarDays} title="Días propios">
            <div className={css.form}>
              <p className={css.muted}>
                Opcional. Se suman al plan general mientras dure la campaña. Si coinciden en día y hora, ese espacio pasa a la
                campaña.
              </p>
              <RulesEditor rules={slots} onChange={setSlots} error={form.of('slots')} />
            </div>
          </Panel>
        </form>
      </Modal>

      <Modal
        eyebrow="Campañas"
        open={left.length > 0}
        onClose={() => setLeft([])}
        busy={running !== undefined}
        title={left.length === 1 ? '1 publicación queda fuera de las fechas nuevas' : `${left.length} publicaciones quedan fuera de las fechas nuevas`}
        description="Todavía no se guardó nada. Elige qué hacer con ellas."
        footer={
          <>
            <Button disabled={running !== undefined} onClick={() => setLeft([])}>
              Cancelar
            </Button>
            <Button variant="primary" loading={running !== undefined} onClick={() => void run('save', () => save(choice))}>
              Guardar campaña
            </Button>
          </>
        }
      >
        <div className={css.form}>
          <ul className={review.summary}>
            {left.map((post) => (
              <li key={post.id}>
                <PostName post={post} />
                <span>{showWhen(post)}</span>
              </li>
            ))}
          </ul>
          <ChoiceCards<Outside>
            label="Qué hacer"
            value={choice}
            onChange={setChoice}
            options={[
              { value: 'keep', label: 'Dejarlas como están', detail: 'Siguen en la campaña y salen en su fecha.' },
              { value: 'undate', label: 'Quitarles la fecha', detail: 'Siguen en la campaña. Lo programado vuelve a borrador.' },
              { value: 'release', label: 'Sacarlas de la campaña', detail: 'Conservan su fecha y su aprobación.' },
            ]}
          />
        </div>
      </Modal>
      {question}
    </>
  )
}
