import { Bookmark, ChevronLeft, ChevronRight, Heart, Image, MessageCircle, Send } from 'lucide-react'
import { useState } from 'react'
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
}: {
  username: string
  caption: string
  format: 'imagen' | 'carrusel' | 'reel'
  pieces: PreviewPiece[]
  /** Portada de un reel. */
  cover?: string
}) {
  const [at, setAt] = useState(0)
  const [open, setOpen] = useState(false)
  const index = Math.min(at, Math.max(pieces.length - 1, 0))
  const piece = pieces[index]
  // Un carrusel usa la proporción de la primera pieza y recorta las demás.
  const first = pieces[0]?.ratio ?? 4 / 5
  const ratio = format === 'reel' ? 9 / 16 : Math.min(Math.max(first, 4 / 5), 1.91)
  const text = caption.trim()
  const firstLine = text.split('\n')[0]!
  const short = firstLine.length > FOLD ? firstLine.slice(0, FOLD).trimEnd() : firstLine
  const folded = !open && short.length < text.length

  return (
    <article className={cx(css.preview, format === 'reel' && css.reel)} aria-label="Vista previa en Instagram">
      <header>
        <img src="/mindware.png" alt="" width={28} height={28} />
        <strong>{username}</strong>
      </header>
      <div className={css.media} style={{ aspectRatio: ratio }}>
        {!piece ? (
          <div className={css.missing}>
            <Image size={28} strokeWidth={1.5} aria-hidden />
            {format === 'reel' ? 'Aquí irá el video' : 'Aquí irá la imagen'}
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
      </div>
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
    </article>
  )
}
