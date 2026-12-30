import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import {
  Button,
  ButtonLink,
  ChoiceCards,
  Columns,
  DateField,
  Modal,
  Notice,
  Panel,
  SelectField,
  Skeleton,
  TextArea,
  TextField,
  useToast,
} from '../../ui'
import { api } from '../api'
import type { Rule } from '../calendar/slots'
import { RulesEditor } from '../calendar/RulesEditor'
import { useLoad, useSubmit } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { usePeople, type PostSummary } from '../posts/post'
import { PostName, showWhen } from '../posts/PostName'
import review from '../review/Review.module.css'
import { useAction } from '../useAction'
import type { Campaign } from './campaign'
import css from './Campaigns.module.css'

type Loaded = { campaign: Campaign; slots: Rule[] }
const NOBODY = 'nadie'

/** Crear, editar, o crear a partir de otra. */
export function CampaignForm() {
  const { id } = useParams()
  const [query] = useSearchParams()
  const source = id ?? query.get('desde')
  return <Loading key={source} id={id} source={source} />
}

function Loading({ id, source }: { id?: string; source: string | null }) {
  const { data, error, reload } = useLoad(async () => (source ? api<Loaded>('GET', `/campaigns/${source}`) : null))
  if (error) return <LoadError error={error} retry={reload} />
  if (data === undefined) return <Skeleton height="20rem" />
  return <Fields id={id} source={data ?? undefined} />
}

type Outside = 'keep' | 'undate' | 'release'

function Fields({ id, source }: { id?: string; source?: Loaded }) {
  const navigate = useNavigate()
  const toast = useToast()
  const people = usePeople()
  const { running, run } = useAction()
  const from = source?.campaign
  const [values, setValues] = useState({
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
  const [slots, setSlots] = useState<Rule[]>(source?.slots ?? [])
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
      await navigate(`/campanas/${id}`)
    } else {
      const created = await api<{ id: string }>('POST', '/campaigns', body)
      toast({ title: 'Campaña creada' })
      await navigate(`/campanas/${created.id}`, { replace: true })
    }
  }
  const form = useSubmit(() => save())
  const ready = values.name.trim() && values.goal.trim() && values.startsOn && values.endsOn && slots.every(({ at }) => at)

  return (
    <>
      <PageHeader title={id ? `Editar ${from!.name}` : 'Campaña nueva'} />
      <form className={css.page} onSubmit={form.submit} noValidate>
        <Columns>
          <Panel title="Lo principal">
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
          <Panel title="Más detalles">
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
        </Columns>
        <Panel title="Días propios">
          <div className={css.form}>
            <p className={css.muted}>
              Opcional. Se suman al plan general mientras dure la campaña. Si coinciden en día y hora, ese espacio pasa a la
              campaña.
            </p>
            <RulesEditor rules={slots} onChange={setSlots} error={form.of('slots')} />
          </div>
        </Panel>
        {form.general && <Notice tone="danger" title={form.general} />}
        <div className={css.end}>
          <ButtonLink to={id ? `/campanas/${id}` : '/campanas'}>Cancelar</ButtonLink>
          <Button type="submit" variant="primary" loading={form.busy} disabled={!ready}>
            {id ? 'Guardar cambios' : 'Crear campaña'}
          </Button>
        </div>
      </form>

      <Modal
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
    </>
  )
}
