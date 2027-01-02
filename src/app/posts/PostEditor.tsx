import { ArrowLeft, ArrowRight, Check, CircleAlert, LoaderCircle, PanelRightClose, PanelRightOpen, Send } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button, ConfirmModal, Modal, Notice, PostPreview, Slide, Stepper, useToast, type FormStep } from '../../ui'
import { api, ApiError } from '../api'
import { captionOf, type Planned } from '../calendar/planned'
import { dayOf, momentAt, showSlot, timeOf } from '../dates'
import { useLoad } from '../hooks'
import { LoadError } from '../LoadError'
import { usePulse } from '../pulse'
import { useAction } from '../useAction'
import { formats, forPreview, pieceThumb, type Outcome, type Post } from './post'
import { CheckList, PostForm, postSteps, stepOf } from './PostForm'
import css from './Posts.module.css'
import { draftOf, useDraft, type Draft, type Saving } from './useDraft'

type Window = { open: boolean; onClose: () => void }

/** Crear o editar una publicación, en un modal. Se guarda sola mientras se escribe. */
export function PostEditor({ id, query, open, onClose }: Window & { id?: string; query: URLSearchParams }) {
  const [turn, setTurn] = useState(0)
  const { data, error, reload } = useLoad(async () => (id ? api<Post>('GET', `/posts/${id}`) : null))
  const plan = id ? null : query.get('plan')
  // Si lo planeado ya no está, se crea igual, sin sus datos.
  const planned = useLoad(async () =>
    plan
      ? api<Planned>('GET', `/planned/${plan}`).catch((failure) => {
          if (failure instanceof ApiError && failure.status === 404) return null
          throw failure
        })
      : null,
  )
  const locked = data && (data.status === 'publicada' || data.leaving)
  if (error || locked) {
    return (
      <Modal eyebrow="Publicaciones" open={open} onClose={onClose} title="Editar publicación" footer={<Button onClick={onClose}>Cerrar</Button>}>
        {!error || error.status === 404 ? (
          <Notice tone="warn" title={error ? 'Esta publicación ya no existe' : 'Ya no se puede editar'}>
            {error ? 'Alguien la eliminó.' : data?.leaving ? 'Se está publicando ahora.' : 'Ya salió en Instagram.'}
          </Notice>
        ) : (
          <LoadError error={error} retry={reload} />
        )}
      </Modal>
    )
  }
  if (planned.error) {
    return (
      <Modal eyebrow="Publicaciones" open={open} onClose={onClose} title="Publicación nueva" footer={<Button onClick={onClose}>Cerrar</Button>}>
        <LoadError error={planned.error} retry={planned.reload} />
      </Modal>
    )
  }
  if (data === undefined || planned.data === undefined) return null
  return (
    <Editor
      key={turn}
      start={data ?? undefined}
      planned={planned.data ?? undefined}
      query={query}
      open={open}
      onClose={onClose}
      onReload={async () => {
        await reload()
        setTurn(turn + 1)
      }}
    />
  )
}

/** Lo que ya se sabe de una publicación nueva, por ejemplo al crearla desde un día. */
function newDraft(query: URLSearchParams, planned?: Planned) {
  const day = query.get('dia')
  const at = day && momentAt(day, query.get('hora') ?? '09:00')
  const format = query.get('formato')
  const draft: Draft = {
    title: planned?.title ?? '',
    format: formats.find(({ value }) => value === format)?.value ?? 'imagen',
    caption: planned ? captionOf(planned) : '',
    interaction: planned?.details.find(({ label }) => label === 'Interacción')?.value ?? '',
    note: planned?.concept ?? '',
    media: [],
    cover: null,
    campaignId: query.get('campana'),
    aiUsed: false,
  }
  return { draft, at: at && new Date(at) > new Date() ? at : null }
}

function Editor({
  start,
  planned,
  query,
  open,
  onClose,
  onReload,
}: Window & { start?: Post; planned?: Planned; query: URLSearchParams; onReload: () => Promise<void> }) {
  const toast = useToast()
  const pulse = usePulse()
  const { running, run } = useAction()
  const [initial] = useState(() => newDraft(query, planned))
  const [post, setPost] = useState(start)
  const [uploading, setUploading] = useState(false)
  const [asking, setAsking] = useState<'upload' | 'unsaved'>()
  const { draft, change, setDate, warnings, flush, drop, state, problem } = useDraft(start ? draftOf(start) : initial.draft, post, setPost, initial.at, planned?.id)

  const [{ step, turn }, setView] = useState({ step: start ? 1 : 0, turn: 0 })
  // Un paso sin visitar no se marca con error: en una nueva, todavía no ha tocado llenarlo.
  const [visited, setVisited] = useState(() => new Set(start ? [0, 1, 2, 3] : [0]))
  const [preview, setPreview] = useState(false)
  const arrived = useRef(0)
  const go = (to: number) => {
    if (to === step) return
    arrived.current = Date.now()
    setVisited((all) => new Set(all).add(to))
    setView({ step: to, turn: Math.sign(to - step) })
  }
  const isDraft = !post || post.status === 'borrador'
  // Aprobada, la fecha se cambia en su ficha: quitarla cancelaría la programación.
  const datable = isDraft || post?.status === 'en_revision'
  const [first] = useState(start ? start.scheduledAt : initial.at)
  const [day, setDay] = useState(first ? dayOf(first) : '')
  const [time, setTime] = useState(first ? timeOf(first) : '')
  const half = datable && !day !== !time
  const when = !datable ? post!.scheduledAt : day && time ? momentAt(day, time) : null
  const pick = (nextDay: string, nextTime: string) => {
    setDay(nextDay)
    setTime(nextTime)
    const next = nextDay && nextTime ? momentAt(nextDay, nextTime) : null
    // A medias no hay nada que guardar, salvo quitar la que tenía.
    if (next || when) setDate(next)
  }

  const story = draft.format === 'historia'
  const titles = postSteps(draft.format)
  const last = step === titles.length - 1
  const blocking = (post?.checks ?? []).filter(({ blocks }) => blocks)
  const filled = [
    true,
    draft.media.length > 0,
    // En una historia es opcional: basta con haberlo visto.
    story ? visited.has(2) : draft.caption.trim() !== '',
    !!(draft.title.trim() || when || draft.campaignId || draft.note.trim()),
  ]
  const steps = titles.map((title, index): FormStep => ({
    title,
    state:
      visited.has(index) && blocking.some((check) => stepOf(check) === index) ? 'problem' : filled[index] ? 'done' : undefined,
  }))

  const touched = state !== 'saved' || post !== start

  const finish = async () => {
    try {
      const saved = await flush()
      if (saved && touched) toast({ title: saved.status === 'borrador' ? 'Borrador guardado' : 'Cambios guardados' })
      onClose()
    } catch {
      // El motivo ya se ve arriba.
      setAsking('unsaved')
    }
  }
  const leave = () => (uploading ? setAsking('upload') : void run('close', finish))

  const send = () =>
    run('submit', async () => {
      const saved = await flush()
      if (!saved) return
      const [outcome] = await api<Outcome[]>('POST', '/posts/submit', { ids: [saved.id] })
      if (!outcome!.ok) {
        toast({ tone: 'danger', title: outcome!.message! })
        const fresh = await api<Post>('GET', `/posts/${saved.id}`)
        setPost(fresh)
        // Lleva a lo primero que hay que corregir.
        const wrong = fresh.checks.filter(({ blocks }) => blocks).map(stepOf)
        if (wrong.length) go(Math.min(...wrong))
        return
      }
      toast({ title: 'Enviada a revisión', detail: 'Avisamos al resto del equipo.' })
      onClose()
      await pulse.refresh()
    })

  return (
    <>
      <Modal
        eyebrow="Publicaciones"
        size={preview ? 'xl' : 'ml2'}
        stage={`${step} ${preview} ${step === 1 && (draft.media.length > 0 || (uploading && draft.format !== 'carrusel'))}`}
        open={open}
        onClose={leave}
        busy={running !== undefined}
        title={start ? `Editar ${start.name}` : 'Publicación nueva'}
        description={when ? `Fecha: ${showSlot(when)}` : 'Sin fecha. Es opcional aquí; para aprobarla sí hará falta.'}
        footnote={<SavingState state={state} started={!!post} />}
        footer={
          <>
            <Button
              variant={isDraft ? 'secondary' : 'primary'}
              loading={running === 'close'}
              disabled={running !== undefined || (!post && !touched)}
              onClick={leave}
            >
              Guardar y cerrar
            </Button>
            {step > 0 && (
              <Button icon={ArrowLeft} onClick={() => go(step - 1)}>
                Atrás
              </Button>
            )}
            {!last && (
              <Button variant={isDraft ? 'primary' : 'secondary'} icon={ArrowRight} onClick={() => go(step + 1)}>
                Siguiente
              </Button>
            )}
            {last && isDraft && (
              <Button
                variant="primary"
                icon={Send}
                loading={running === 'submit'}
                disabled={running !== undefined || uploading || half || (!post && !touched)}
                // Un doble clic en «Siguiente» no debe enviarla.
                onClick={() => Date.now() - arrived.current > 500 && void send()}
              >
                Enviar a revisión
              </Button>
            )}
          </>
        }
      >
        {state === 'conflict' && (
          <Notice
            tone="warn"
            title="Alguien la cambió mientras la editabas"
            action={
              <Button
                size="sm"
                onClick={() => {
                  drop()
                  void onReload()
                }}
              >
                Cargar la última versión
              </Button>
            }
          >
            Tus últimos cambios no se guardaron. Cópialos antes de cargarla si los necesitas.
          </Notice>
        )}
        {state === 'failed' && (
          <Notice
            tone="danger"
            title={problem ?? 'No se pudo guardar'}
            action={<Button size="sm" onClick={() => void flush().catch(() => {})}>Guardar otra vez</Button>}
          />
        )}
        {(post?.status === 'aprobada' || post?.status === 'programada') && (
          <Notice tone="warn" title="Ya está aprobada">
            Si cambias {story ? 'la pieza o la interacción' : 'el texto o las piezas'}, vuelve a borrador y habrá que aprobarla otra vez.
          </Notice>
        )}
        <div className={css.guided} data-open={preview || undefined}>
          <div className={css.column}>
            <div className={css.steps}>
              <Stepper label="Pasos de la publicación" steps={steps} current={step} onChange={go} />
              <Button
                size="sm"
                icon={preview ? PanelRightClose : PanelRightOpen}
                aria-expanded={preview}
                onClick={() => setPreview(!preview)}
              >
                {preview ? 'Ocultar vista previa' : 'Vista previa'}
              </Button>
            </div>
            {last && isDraft && blocking.length > 0 && (
              <div>
                <p>Antes de enviarla a revisión falta:</p>
                <CheckList checks={blocking} />
              </div>
            )}
            <PostForm step={step} turn={turn} draft={draft} change={change} checks={post?.checks ?? []} postId={post?.id} onUploading={setUploading} date={datable ? { day, time, warnings, pick } : undefined} />
          </div>
          {preview && (
            <aside className={css.inside} aria-label="Vista previa">
              <Slide view="preview" turn={1}>
                <PostPreview
                  username={pulse.username}
                  caption={draft.caption}
                  interaction={draft.interaction}
                  format={draft.format}
                  pieces={forPreview(draft.media)}
                  cover={(draft.cover && pieceThumb(draft.cover)) ?? undefined}
                />
              </Slide>
            </aside>
          )}
        </div>
      </Modal>
      <ConfirmModal
        eyebrow="Publicaciones"
        open={asking !== undefined}
        onClose={() => setAsking(undefined)}
        title={asking === 'upload' ? 'Hay archivos subiéndose' : 'No se pudo guardar'}
        description={
          asking === 'upload' ? 'Si cierras ahora, los que no terminaron se pierden.' : 'Si cierras ahora, se pierden tus últimos cambios.'
        }
        confirmLabel="Cerrar de todos modos"
        onConfirm={() => {
          const lost = asking === 'unsaved'
          setAsking(undefined)
          if (!lost) return void run('close', finish)
          drop()
          onClose()
        }}
      />
    </>
  )
}

function SavingState({ state, started }: { state: Saving; started: boolean }) {
  const [Icon, text] =
    state === 'failed' || state === 'conflict'
      ? [CircleAlert, 'Sin guardar']
      : state !== 'saved'
        ? [LoaderCircle, 'Guardando']
        : started
          ? [Check, 'Guardado']
          : [undefined, 'Se guarda sola mientras escribes']
  return (
    <span className={css.saving} role="status">
      {Icon && <Icon size={15} aria-hidden />} {text}
    </span>
  )
}
