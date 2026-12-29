import { Image, Images, Play } from 'lucide-react'
import { cx } from './cx'
import css from './Thumb.module.css'

/** Miniatura de una pieza. El nombre va escrito al lado, así que es decorativa. */
export function Thumb({
  src,
  video = false,
  pieces = 1,
  size = 'md',
}: {
  /** Sin imagen se ve el hueco. */
  src?: string | null
  video?: boolean
  /** Con más de una, avisa de que es un carrusel. */
  pieces?: number
  size?: 'sm' | 'md' | 'lg'
}) {
  const Mark = video ? Play : pieces > 1 ? Images : undefined
  return (
    <span className={cx(css.thumb, css[size])} aria-hidden>
      {src ? <img src={src} alt="" loading="lazy" /> : <Image size={16} />}
      {Mark && src && (
        <span className={css.mark}>
          <Mark size={size === 'lg' ? 14 : 10} />
        </span>
      )}
    </span>
  )
}
