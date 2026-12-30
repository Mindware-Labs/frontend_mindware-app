import { AlignLeft, CircleAlert, FolderTree, History, Images, Lightbulb, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  Button,
  DropZone,
  IconButton,
  MediaStrip,
  Modal,
  Notice,
  Panel,
  Segmented,
  SelectField,
  Skeleton,
  TextArea,
  TextField,
  type PickedFile,
  type StripItem,
} from '../../ui'
import { api, ApiError } from '../api'
import { showMoment } from '../dates'
import { useDialog, useLoad, useSubmit } from '../hooks'
import { usePulse } from '../pulse'
import { formats, pieceThumb, useCampaigns, type Check, type Format, type Piece } from './post'
import css from './Posts.module.css'
import { MEDIA_TYPES, uploadMedia } from './upload'
import type { Draft } from './useDraft'

const MAX_CAPTION = 2200
const NONE = 'ninguna'

type Upload = { id: string; name: string; progress: number; error?: string }

/** Campos de una publicación. Quien la usa decide cuándo se guarda. */
export function PostForm({
  draft,
  change,
  checks,
  postId,
  onUploading,
}: {
  draft: Draft
  change: (part: Partial<Draft>) => void
  checks: Check[]
  /** Sin ella todavía no hay versiones anteriores. */
  postId?: string
  /** Avisa de si queda algo subiéndose. */
  onUploading?: (uploading: boolean) => void
}) {
  const { writer } = usePulse()
  const campaigns = useCampaigns().filter(({ id, state }) => state !== 'cerrada' || id === draft.campaignId)
  const [uploads, setUploads] = useState<Upload[]>([])
  const writing = useDialog<true>()
  const versions = useDialog<true>()
  // Las subidas terminan más tarde: necesitan las piezas que haya en ese momento.
  const current = useRef(draft)
  current.current = draft

  const uploading = uploads.some(({ error }) => !error)
  useEffect(() => onUploading?.(uploading), [uploading, onUploading])

  const reel = draft.format === 'reel'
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

  const addPiece = (piece: Piece) => {
    const { media, format } = current.current
    if (media.some(({ id }) => id === piece.id)) return
    const next = [...media, piece]
    // El formato se deduce de lo subido, salvo que ya encaje.
    const guess: Format =
      next.length > 1 ? 'carrusel' : piece.kind === 'video' ? 'reel' : format === 'carrusel' ? 'carrusel' : 'imagen'
    current.current = { ...current.current, media: next, format: guess }
    change({ media: next, format: guess })
  }

  const items: StripItem[] = [
    ...draft.media.map((piece) => ({
      id: piece.id,
      name: piece.name,
      src: pieceThumb(piece),
      video: piece.kind === 'video',
    })),
    ...uploads,
  ]

  return (
    <>
      <Panel
        icon={Images}
        title="Piezas"
        action={
          <Segmented<Format>
            label="Formato"
            value={draft.format}
            onChange={(format) => change({ format, cover: format === 'reel' ? draft.cover : null })}
            options={formats}
          />
        }
      >
        <div className={css.form}>
          {items.length > 0 && (
            <MediaStrip
              label="Piezas de la publicación"
              items={items}
              onMove={(from, to) => {
                if (from >= draft.media.length || to >= draft.media.length) return
                const media = draft.media.toSpliced(from, 1).toSpliced(to, 0, draft.media[from]!)
                change({ media })
              }}
              onRemove={(id) => {
                setUploads((all) => all.filter((item) => item.id !== id))
                if (draft.media.some((piece) => piece.id === id)) change({ media: draft.media.filter((piece) => piece.id !== id) })
              }}
            />
          )}
          <DropZone
            compact={items.length > 0}
            title={items.length ? 'Añade más piezas' : reel ? 'Suelta aquí el video' : 'Suelta aquí las imágenes o el video'}
            hint={
              items.length
                ? undefined
                : 'JPG, PNG, WebP, MP4 o MOV. Las imágenes se convierten a JPG y se ajustan al tamaño de Instagram.'
            }
            accept={MEDIA_TYPES}
            onFiles={(files) => void upload(files, addPiece)}
          />
          <CheckList checks={mediaChecks} />
          {reel && (
            <div className={css.cover}>
              {draft.cover && (
                <MediaStrip
                  label="Portada"
                  items={[{ id: draft.cover.id, name: draft.cover.name, src: pieceThumb(draft.cover) }]}
                  onRemove={() => change({ cover: null })}
                />
              )}
              <DropZone
                compact
                multiple={false}
                title={draft.cover ? 'Cambia la portada' : 'Portada del reel, opcional'}
                hint={draft.cover ? undefined : 'Sin ella, Instagram usa un cuadro del video.'}
                accept="image/jpeg,image/png,image/webp"
                onFiles={(files) => void upload(files, (cover) => change({ cover }))}
              />
            </div>
          )}
          {draft.media.map((piece, index) =>
            piece.kind === 'video' ? null : (
              <TextField
                key={piece.id}
                label={draft.media.length > 1 ? `Texto alternativo de la pieza ${index + 1}` : 'Texto alternativo'}
                hint={index === 0 ? 'Describe la imagen para quien no puede verla.' : undefined}
                optional
                maxLength={1000}
                value={piece.alt}
                onChange={(event) =>
                  change({
                    media: draft.media.map((other) => (other.id === piece.id ? { ...other, alt: event.target.value } : other)),
                  })
                }
              />
            ),
          )}
        </div>
      </Panel>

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
            rows={9}
            limit={MAX_CAPTION}
            value={draft.caption}
            onChange={(event) => change({ caption: event.target.value })}
          />
          {/* El contador ya avisa del largo. */}
          <CheckList checks={checks.filter((check) => check.field === 'caption' && !check.message.startsWith('Al texto le sobran'))} />
        </div>
      </Panel>

      <Panel icon={FolderTree} title="Organización">
        <div className={css.form}>
          <div className={css.pair}>
            <TextField
              label="Título interno"
              hint="Para encontrarla aquí. No se publica."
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
            rows={2}
            value={draft.note}
            onChange={(event) => change({ note: event.target.value })}
          />
        </div>
      </Panel>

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
          rows={3}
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
            rows={9}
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
