import { AlignLeft, ArrowLeft, ArrowRight, CircleAlert, FolderTree, Hand, History, ImageUp, Images, LayoutGrid, Lightbulb, MousePointerClick, RefreshCw, Sparkles, Trash2, Zap } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import {
  Button,
  ChoiceCards,
  DateField,
  DropZone,
  FileButton,
  IconButton,
  KindBadge,
  MediaStrip,
  Modal,
  Notice,
  Panel,
  PostPreview,
  SelectField,
  Skeleton,
  Slide,
  TextArea,
  TextField,
  TimeField,
  today,
  type PickedFile,
  type StripItem,
} from '../../ui'
import { api, ApiError } from '../api'
import { showMoment } from '../dates'
import { useDialog, useLoad, useSubmit } from '../hooks'
import { usePulse } from '../pulse'
import { formatOf, formats, forPreview, isTall, pieceThumb, useCampaigns, type Check, type Format, type Piece } from './post'
import css from './Posts.module.css'
import { MEDIA_TYPES, uploadMedia } from './upload'
import type { Draft } from './useDraft'

const MAX_CAPTION = 2200
const MAX_INTERACTION = 300
const NONE = 'ninguna'

/** Qué es cada tipo y qué piezas lleva. */
export const types: Record<Format, { detail: string; accept: string; empty: string; hint: string }> = {
  imagen: {
    detail: 'Una sola imagen.',
    accept: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp',
    empty: 'Suelta aquí la imagen',
    hint: 'JPG, PNG o WebP. Se convierte a JPG y se ajusta al tamaño de Instagram. Si son varias, elige carrusel en «Tipo».',
  },
  carrusel: {
    detail: 'De 2 a 20 imágenes o videos que se pasan con el dedo.',
    accept: MEDIA_TYPES,
    empty: 'Suelta aquí las imágenes o los videos',
    hint: 'JPG, PNG, WebP, MP4 o MOV. Las imágenes se convierten a JPG y se ajustan al tamaño de Instagram.',
  },
  reel: {
    detail: 'Un video vertical, con una portada opcional.',
    accept: 'video/mp4,video/quicktime,.mp4,.mov',
    empty: 'Suelta aquí el video',
    hint: 'MP4 o MOV.',
  },
  historia: {
    detail: 'Una imagen o un video vertical que se ve 24 horas.',
    accept: MEDIA_TYPES,
    empty: 'Suelta aquí la imagen o el video',
    hint: 'JPG, PNG, WebP, MP4 o MOV, en vertical 9:16. El video, de 3 a 60 segundos y de hasta 100 MB.',
  },
}
export const isVideo = ({ type, name }: File) => type.startsWith('video/') || /\.(mp4|mov|m4v)$/i.test(name)

type Upload = { id: string; name: string; progress: number; error?: string }

/** Pasos para crear una publicación. */
export const postSteps = (format: Format) =>
  ['Tipo', format === 'carrusel' ? 'Piezas' : 'Pieza', format === 'historia' ? 'Interacción' : 'Texto', 'Organización'] as const
/** En qué paso se arregla cada aviso. */
export const stepOf = ({ field }: Check) => (field === 'media' ? 1 : field === 'caption' || field === 'interaction' ? 2 : 3)

/** Campos de una publicación, un paso cada vez. Sigue montado al cambiar de paso: lo que se está subiendo no se corta. */
export function PostForm({
  step,
  turn,
  draft,
  change,
  checks,
  postId,
  onUploading,
  date,
}: {
  step: number
  /** Hacia dónde se fue: 1 adelante, -1 atrás. */
  turn: number
  draft: Draft
  /** Con `save` en falso, no crea el borrador si aún no existe. */
  change: (part: Partial<Draft>, save?: boolean) => void
  checks: Check[]
  /** Sin ella todavía no hay versiones anteriores. */
  postId?: string
  /** Avisa de si queda algo subiéndose. */
  onUploading?: (uploading: boolean) => void
  /** Cuándo sale. Sin ella, no se cambia aquí. */
  date?: { day: string; time: string; warnings: string[]; pick: (day: string, time: string) => void }
}) {
  const { writer, username } = usePulse()
  const campaigns = useCampaigns().filter(({ id, state }) => state !== 'cerrada' || id === draft.campaignId)
  const [uploads, setUploads] = useState<Upload[]>([])
  const writing = useDialog<true>()
  const versions = useDialog<true>()
  // Las subidas terminan más tarde: necesitan las piezas que haya en ese momento.
  const current = useRef(draft)
  current.current = draft

  const uploading = uploads.some(({ error }) => !error)
  // Antes de pintar: la modal crece con suavidad al aparecer la pieza.
  useLayoutEffect(() => onUploading?.(uploading), [uploading, onUploading])

  const reel = draft.format === 'reel'
  const story = draft.format === 'historia'
  const single = draft.format !== 'carrusel'
  const type = types[draft.format]
  const mediaChecks = checks.filter((check) => check.field === 'media')

  const upload = async (files: PickedFile[], use: (piece: Piece) => void) => {
    await Promise.all(
      files.map(async ({ file }) => {
        const id = crypto.randomUUID()
        const update = (part: Partial<Upload>) =>
          setUploads((all) => all.map((item) => (item.id === id ? { ...item, ...part } : item)))
        setUploads((all) => [...all, { id, name: file.name, progress: 0 }])
        try {
          const piece = await uploadMedia(file, (progress) => update({ progress }))
          setUploads((all) => all.filter((item) => item.id !== id))
          use(piece)
        } catch (error) {
          if (!(error instanceof ApiError)) throw error
          update({ error: error.message })
        }
      }),
    )
  }

  /** Con `old`, la nueva ocupa el sitio de esa pieza. */
  const addPieces = (files: PickedFile[], old?: string) => {
    const wrong = (file: File) => (draft.format === 'imagen' && isVideo(file)) || (reel && !isVideo(file))
    // Al soltar un archivo, el navegador no comprueba su tipo.
    setUploads((all) => [
      ...all.filter(({ error }) => !error),
      ...files
        .filter(({ file }) => wrong(file))
        .map(({ file }) => ({
          id: crypto.randomUUID(),
          name: file.name,
          progress: 0,
          error: reel ? 'Un reel lleva un video, no una imagen.' : 'Este tipo no admite video.',
        })),
    ])
    return upload(
      files.filter(({ file }) => !wrong(file)),
      (piece) => {
        const { media } = current.current
        if (media.some(({ id }) => id === piece.id)) return
        const place = media.findIndex(({ id }) => id === old)
        const next = place < 0 ? [...media, piece] : media.with(place, piece)
        current.current = { ...current.current, media: next }
        change({ media: next })
        setAt(next.indexOf(piece))
      },
    )
  }

  // La pieza que se ve en grande. Sus acciones y su texto alternativo van al lado.
  const [at, setAt] = useState(0)
  const index = Math.min(at, Math.max(draft.media.length - 1, 0))
  const piece = draft.media[index]
  const pending = uploads.filter(({ error }) => !error)
  const done = pending.reduce((sum, { progress }) => sum + progress, 0) / (pending.length || 1)
  const busy = !single || !pending.length ? undefined : done < 1 ? `Subiendo ${Math.round(done * 100)} %` : 'Preparando'
  // En imagen y reel, el avance se ve sobre la pieza; aquí quedan solo los errores.
  const listed: StripItem[] = single ? uploads.filter(({ error }) => error) : uploads
  const what = piece?.kind === 'video' ? 'video' : 'imagen'

  const move = (from: number, to: number) => {
    change({ media: draft.media.toSpliced(from, 1).toSpliced(to, 0, draft.media[from]!) })
    setAt(to)
  }

  return (
    <>
      <Slide view={step} turn={turn}>
        {step === 0 && (
          <Panel icon={LayoutGrid} title="Tipo">
            <ChoiceCards<Format>
              tiles
              label="¿Qué vas a publicar?"
              value={draft.format}
              onChange={(format) => change({ format, cover: format === 'reel' ? draft.cover : null }, false)}
              options={formats.map((format) => ({ ...format, detail: types[format.value].detail, kind: format.value }))}
            />
          </Panel>
        )}
        {step === 1 && (
          <Panel
            icon={Images}
            title={single ? 'Pieza' : 'Piezas'}
            action={<KindBadge kind={draft.format} {...formatOf(draft.format)} />}
          >
            <div className={css.form}>
              {(piece || busy) && (
                <div className={css.stage} data-tall={isTall(draft.format) || undefined}>
                  <PostPreview
                    only
                    username={username}
                    caption=""
                    format={draft.format}
                    pieces={forPreview(draft.media)}
                    cover={(draft.cover && pieceThumb(draft.cover)) ?? undefined}
                    at={index}
                    onAt={setAt}
                    busy={busy}
                  />
                  {piece && (
                    <div className={css.form}>
                      <div>
                        <strong className={css.file}>{piece.name}</strong>
                        {draft.media.length > 1 && (
                          <p className={css.muted}>
                            Pieza {index + 1} de {draft.media.length}
                          </p>
                        )}
                      </div>
                      <div className={css.row}>
                        <FileButton
                          icon={RefreshCw}
                          accept={type.accept}
                          loading={pending.length > 0}
                          onPick={(file) => void addPieces([{ file, path: file.name }], piece.id)}
                        >
                          {`Cambiar ${what}`}
                        </FileButton>
                        <Button
                          icon={Trash2}
                          disabled={pending.length > 0}
                          onClick={() => change({ media: draft.media.filter(({ id }) => id !== piece.id) })}
                        >
                          Eliminar
                        </Button>
                      </div>
                      {draft.media.length > 1 && (
                        <div className={css.order}>
                          <span>Mover en el carrusel</span>
                          <div>
                            <IconButton
                              size="sm"
                              icon={ArrowLeft}
                              label="Mover antes"
                              disabled={index === 0}
                              onClick={() => move(index, index - 1)}
                            />
                            <IconButton
                              size="sm"
                              icon={ArrowRight}
                              label="Mover después"
                              disabled={index === draft.media.length - 1}
                              onClick={() => move(index, index + 1)}
                            />
                          </div>
                        </div>
                      )}
                      {reel && (
                        <div className={css.cover}>
                          <div>
                            <strong>Portada</strong>
                            <p className={css.muted}>
                              {draft.cover ? draft.cover.name : 'Opcional. Sin ella, Instagram usa un cuadro del video.'}
                            </p>
                          </div>
                          <div className={css.row}>
                            <FileButton
                              icon={ImageUp}
                              accept="image/jpeg,image/png,image/webp"
                              loading={pending.length > 0}
                              onPick={(file) => void upload([{ file, path: file.name }], (cover) => change({ cover }))}
                            >
                              {draft.cover ? 'Cambiar portada' : 'Elegir portada'}
                            </FileButton>
                            {draft.cover && (
                              <Button icon={Trash2} onClick={() => change({ cover: null })}>
                                Quitar
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                      {piece.kind === 'imagen' && !story && (
                        <TextArea
                          key={piece.id}
                          label="Texto alternativo"
                          hint="Describe la imagen para quien no puede verla."
                          optional
                          maxLength={1000}
                          value={piece.alt}
                          onChange={(event) =>
                            change({
                              media: draft.media.map((other) => (other.id === piece.id ? { ...other, alt: event.target.value } : other)),
                            })
                          }
                        />
                      )}
                    </div>
                  )}
                </div>
              )}
              {draft.media.length > 1 && (
                <MediaStrip
                  label="Orden de las piezas"
                  items={draft.media.map((item) => ({
                    id: item.id,
                    name: item.name,
                    src: pieceThumb(item),
                    video: item.kind === 'video',
                  }))}
                  current={index}
                  onSelect={setAt}
                  onMove={move}
                />
              )}
              {listed.length > 0 && (
                <MediaStrip
                  label="Archivos por subir"
                  items={listed}
                  onRemove={(id) => setUploads((all) => all.filter((item) => item.id !== id))}
                />
              )}
              {(single ? !piece && !busy : true) && (
                <DropZone
                  compact={draft.media.length > 0}
                  multiple={!single}
                  title={draft.media.length ? 'Añade más piezas' : type.empty}
                  hint={draft.media.length ? undefined : type.hint}
                  accept={type.accept}
                  onFiles={(files) => void addPieces(files)}
                />
              )}
              <CheckList checks={mediaChecks} />
            </div>
          </Panel>
        )}
        {step === 2 && story && (
          <Panel icon={MousePointerClick} title="Interacción">
            <div className={css.form}>
              <InteractionField value={draft.interaction} onChange={(interaction) => change({ interaction })} />
              <CheckList checks={checks.filter((check) => check.field === 'interaction')} />
            </div>
          </Panel>
        )}
        {step === 2 && !story && (
          <Panel
            icon={AlignLeft}
            title="Texto"
            action={
              <div className={css.row}>
                {postId && (
                  <IconButton icon={History} label="Versiones anteriores" size="sm" onClick={() => versions.show(true)} />
                )}
                {writer && (
                  <Button size="sm" icon={Sparkles} onClick={() => writing.show(true)}>
                    Ayuda de IA
                  </Button>
                )}
              </div>
            }
          >
            <div className={css.form}>
              <TextArea
                label="Texto de la publicación"
                limit={MAX_CAPTION}
                value={draft.caption}
                onChange={(event) => change({ caption: event.target.value })}
              />
              {/* El contador ya avisa del largo. */}
              <CheckList checks={checks.filter((check) => check.field === 'caption' && !check.message.startsWith('Al texto le sobran'))} />
            </div>
          </Panel>
        )}
        {step === 3 && (
          <Panel icon={FolderTree} title="Organización">
            <div className={css.form}>
              {date && (
                <div className={css.pair}>
                  <DateField
                    label="Día"
                    optional
                    hint="Si no lo sabes, se pone al aprobarla."
                    min={today()}
                    value={date.day}
                    // Sin día, la hora sola no dice nada.
                    onChange={(day) => date.pick(day, day && date.time)}
                    error={!date.day && date.time ? 'Elige también el día.' : undefined}
                  />
                  <TimeField
                    label="Hora"
                    optional
                    hint="Hora de República Dominicana."
                    value={date.time}
                    onChange={(time) => date.pick(date.day, time)}
                    error={date.day && !date.time ? 'Elige también la hora.' : undefined}
                  />
                </div>
              )}
              {date && date.warnings.length > 0 && (
                <ul className={css.checks}>
                  {date.warnings.map((text) => (
                    <li key={text}>
                      <Lightbulb size={15} aria-hidden />
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              )}
              <div className={css.pair}>
                <TextField
                  label="Título interno"
                  hint={story ? 'El nombre con el que la verás aquí. No se publica.' : 'Para encontrarla aquí. No se publica.'}
                  optional
                  maxLength={120}
                  value={draft.title}
                  onChange={(event) => change({ title: event.target.value })}
                />
                <SelectField
                  label="Campaña"
                  value={draft.campaignId ?? NONE}
                  onChange={(id) => change({ campaignId: id === NONE ? null : id })}
                  options={[{ value: NONE, label: 'Sin campaña' }, ...campaigns.map(({ id, name }) => ({ value: id, label: name }))]}
                />
              </div>
              <TextArea
                label="Nota interna"
                hint="Solo la ve el equipo."
                optional
                value={draft.note}
                onChange={(event) => change({ note: event.target.value })}
              />
            </div>
          </Panel>
        )}
      </Slide>

      <WriterModal
        key={`w${writing.key}`}
        open={writing.open}
        onClose={writing.close}
        draft={draft}
        onUse={(caption) => {
          change({ caption, aiUsed: true })
          writing.close()
        }}
      />
      {postId && (
        <VersionsModal
          key={`v${versions.key}`}
          open={versions.open}
          onClose={versions.close}
          postId={postId}
          onUse={(caption) => {
            change({ caption })
            versions.close()
          }}
        />
      )}
    </>
  )
}

/** Lo que se toca en una historia. Decide quién la publica, y se dice al escribirlo. */
export function InteractionField({ value, onChange, error }: { value: string; onChange: (value: string) => void; error?: string }) {
  const Icon = value.trim() ? Hand : Zap
  return (
    <>
      <TextArea
        label="Encuesta, pregunta o enlace"
        optional
        hint="Por ejemplo, «Encuesta: Una sola / Perdí la cuenta»."
        limit={MAX_INTERACTION}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        error={error}
      />
      <p className={css.who} role="status">
        <Icon size={18} aria-hidden />
        <span>
          <strong>{value.trim() ? 'La publica una persona' : 'Sale sola a su hora'}</strong>
          {value.trim()
            ? 'Instagram no deja poner esto desde una app. A su hora te avisamos para que la publiques desde Instagram.'
            : 'Si le pones una encuesta, una pregunta o un enlace, la publica una persona.'}
        </span>
      </p>
    </>
  )
}

/** Lo que impide enviarla, en rojo; lo que solo conviene mejorar, sin alarma. */
export function CheckList({ checks }: { checks: Check[] }) {
  if (!checks.length) return null
  return (
    <ul className={css.checks}>
      {checks.map(({ blocks, message }) => (
        <li key={message} data-blocks={blocks || undefined}>
          {blocks ? <CircleAlert size={15} aria-hidden /> : <Lightbulb size={15} aria-hidden />}
          <span>
            <span className="sr-only">{blocks ? 'Hay que corregirlo: ' : 'Recomendación: '}</span>
            {message}
          </span>
        </li>
      ))}
    </ul>
  )
}

function WriterModal({
  open,
  onClose,
  draft,
  onUse,
}: {
  open: boolean
  onClose: () => void
  draft: Draft
  onUse: (caption: string) => void
}) {
  const [idea, setIdea] = useState('')
  const [proposal, setProposal] = useState<string>()
  const form = useSubmit(async () => {
    const { caption } = await api<{ caption: string }>('POST', '/ai/caption', {
      idea,
      caption: draft.caption,
      format: draft.format,
    })
    setProposal(caption)
  })
  return (
    <Modal
      eyebrow="Publicaciones"
      open={open}
      onClose={onClose}
      busy={form.busy}
      title="Ayuda de IA para el texto"
      description="Propone un texto; tú decides si lo usas. Quedará registrado en la auditoría."
      footer={
        proposal !== undefined && (
          <Button variant="primary" disabled={!proposal.trim()} onClick={() => onUse(proposal)}>
            Usar este texto
          </Button>
        )
      }
    >
      <form className={css.form} onSubmit={form.submit} noValidate>
        <TextArea
          label="¿De qué trata?"
          hint={draft.caption.trim() ? 'Partirá del texto que ya escribiste.' : 'Una o dos frases con los datos que debe incluir.'}
          value={idea}
          onChange={(event) => setIdea(event.target.value)}
          error={form.of('idea') ?? form.general}
        />
        <div className={css.end}>
          <Button type="submit" icon={Sparkles} loading={form.busy}>
            {proposal === undefined ? 'Proponer un texto' : 'Proponer otro'}
          </Button>
        </div>
        {proposal !== undefined && (
          <TextArea
            label="Propuesta"
            hint="Revisa los datos antes de usarla. Puedes cambiarla aquí."
            limit={MAX_CAPTION}
            value={proposal}
            onChange={(event) => setProposal(event.target.value)}
          />
        )}
      </form>
    </Modal>
  )
}

type Version = { version: number; caption: string; author: string; at: string }

function VersionsModal({
  open,
  onClose,
  postId,
  onUse,
}: {
  open: boolean
  onClose: () => void
  postId: string
  onUse: (caption: string) => void
}) {
  return (
    <Modal eyebrow="Publicaciones" open={open} onClose={onClose} title="Versiones anteriores del texto">
      {open && <Versions postId={postId} onUse={onUse} />}
    </Modal>
  )
}

function Versions({ postId, onUse }: { postId: string; onUse: (caption: string) => void }) {
  const { data, error } = useLoad(() => api<Version[]>('GET', `/posts/${postId}/versions`))
  if (error) return <Notice tone="danger" title={error.message} />
  if (!data) return <Skeleton />
  if (data.length < 2) return <p>Todavía no hay otras. Aquí aparecerán los textos que vayas cambiando.</p>
  return (
    <ol className={css.versions}>
      {data.map(({ caption, author, at }, index) => (
        <li key={at}>
          <div>
            <strong>{index === 0 ? 'Actual' : showMoment(at)}</strong>
            <span>{author}</span>
            {index > 0 && (
              <Button size="sm" onClick={() => onUse(caption)}>
                Recuperar
              </Button>
            )}
          </div>
          <p>{caption || 'Sin texto'}</p>
        </li>
      ))}
    </ol>
  )
}
