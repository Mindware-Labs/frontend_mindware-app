import { Bookmark, ChevronLeft, ChevronRight, Heart, Image, MessageCircle, Send } from 'lucide-react'
import { useState } from 'react'
import { Spinner } from './Button'
import { cx } from './cx'
import css from './PostPreview.module.css'

export type PreviewPiece = { id: string; src: string; poster?: string; video?: boolean; alt: string; ratio: number }

/** Lo que Instagram muestra antes de «más». */
const FOLD = 125

/** Cómo quedará en Instagram. Las proporciones son las que aplica al publicar. */
export function PostPreview({
  username,
  caption,
  format,
  pieces,
  cover,
  at: chosen,
  onAt,
  interaction = '',
  only = false,
  busy,
}: {
  username: string
  caption: string
  format: 'imagen' | 'carrusel' | 'reel' | 'historia'
  pieces: PreviewPiece[]
  /** Portada de un reel. */
  cover?: string
  /** Pieza que se ve, si la lleva la pantalla. */
  at?: number
  onAt?: (index: number) => void
  /** Encuesta, pregunta o enlace de una historia: «Encuesta: Sí / No». */
  interaction?: string
  /** Solo la cuenta y las piezas, para editarlas: sin iconos ni texto. */
  only?: boolean
  /** Lo que está pasando con la pieza, como «Subiendo 40 %». Se ve encima. */
  busy?: string
}) {
  const [own, setOwn] = useState(0)
  const at = chosen ?? own
  const setAt = onAt ?? setOwn
  const [open, setOpen] = useState(false)
  const index = Math.min(at, Math.max(pieces.length - 1, 0))
  const piece = pieces[index]
  // Un carrusel usa la proporción de la primera pieza y recorta las demás.
  const first = pieces[0]?.ratio ?? 4 / 5
  const story = format === 'historia'
  const ratio = story || format === 'reel' ? 9 / 16 : Math.min(Math.max(first, 4 / 5), 1.91)
  const text = caption.trim()
  const firstLine = text.split('\n')[0]!
  const short = firstLine.length > FOLD ? firstLine.slice(0, FOLD).trimEnd() : firstLine
  const folded = !open && short.length < text.length

  return (
    <article className={cx(css.preview, format === 'reel' && css.reel, story && css.story)} aria-label={only ? 'Piezas, como se verán en Instagram' : 'Vista previa en Instagram'}>
      <header>
        <img src="/mindware.png" alt="" width={28} height={28} />
        <strong>{username}</strong>
      </header>
      <div className={css.media} style={{ aspectRatio: ratio }}>
        {!piece ? (
          <div className={css.missing}>
            <Image size={28} strokeWidth={1.5} aria-hidden />
            {story ? 'Aquí irá la imagen o el video' : format === 'reel' ? 'Aquí irá el video' : 'Aquí irá la imagen'}
          </div>
        ) : piece.video ? (
          <video key={piece.id} src={piece.src} poster={cover ?? piece.poster} controls playsInline preload="metadata" aria-label={piece.alt || 'Video'} />
        ) : (
          <img key={piece.id} src={piece.src} alt={piece.alt || 'Imagen sin texto alternativo'} />
        )}
        {pieces.length > 1 && (
          <>
            <span className={css.count}>
              {index + 1}/{pieces.length}
            </span>
            {index > 0 && (
              <button type="button" className={css.previous} aria-label="Pieza anterior" onClick={() => setAt(index - 1)}>
                <ChevronLeft size={18} aria-hidden />
              </button>
            )}
            {index < pieces.length - 1 && (
              <button type="button" className={css.next} aria-label="Pieza siguiente" onClick={() => setAt(index + 1)}>
                <ChevronRight size={18} aria-hidden />
              </button>
            )}
          </>
        )}
        {story && !only && interaction.trim() && <Sticker text={interaction.trim()} />}
        {busy && (
          <span className={css.busy} role="status">
            <Spinner /> {busy}
          </span>
        )}
      </div>
      {!only && !story && (
        <>
          <div className={css.icons} aria-hidden>
            <Heart size={21} />
            <MessageCircle size={21} />
            <Send size={21} />
            <Bookmark size={21} />
          </div>
          <p className={css.caption}>
            {text ? (
              <>
                <strong>{username}</strong> {folded ? `${short}… ` : text}
                {folded && (
                  <button type="button" onClick={() => setOpen(true)}>
                    más
                  </button>
                )}
              </>
            ) : (
              <span>Sin texto</span>
            )}
          </p>
        </>
      )}
    </article>
  )
}

/** Lo que se toca en una historia. «Encuesta: Sí / No» se ve con sus dos respuestas. */
function Sticker({ text }: { text: string }) {
  const [, kind, rest] = /^([^:]{3,24}):\s+(.+)$/s.exec(text) ?? [undefined, undefined, text]
  const answers = rest!.split(/\s+\/\s+/)
  return (
    <div className={css.sticker}>
      {kind && <small>{kind}</small>}
      {answers.length > 1 ? (
        <ul>
          {answers.map((answer) => (
            <li key={answer}>{answer}</li>
          ))}
        </ul>
      ) : (
        <strong>{rest}</strong>
      )}
    </div>
  )
}
