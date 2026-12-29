import css from './Avatar.module.css'
import { cx } from './cx'

/** Foto de una persona o sus iniciales. El nombre va siempre escrito al lado. */
export function Avatar({ name, photo, size = 'md' }: { name: string; photo?: string | null; size?: 'md' | 'lg' }) {
  const words = name.split(' ')
  const initials = words[0]!.charAt(0) + (words.length > 1 ? words.at(-1)!.charAt(0) : '')
  return (
    <span className={cx(css.avatar, css[size])} aria-hidden>
      {photo ? <img src={photo} alt="" /> : initials.toUpperCase()}
    </span>
  )
}
