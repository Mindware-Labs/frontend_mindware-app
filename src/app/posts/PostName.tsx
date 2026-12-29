import { Thumb } from '../../ui'
import { showSlot } from '../dates'
import { thumbUrl, type PostSummary } from './post'
import css from './Posts.module.css'

/** Miniatura y nombre, para la primera columna de una tabla. */
export const PostName = ({ post }: { post: Pick<PostSummary, 'name' | 'thumb' | 'format' | 'pieces'> }) => (
  <span className={css.name}>
    <Thumb src={thumbUrl(post.thumb)} video={post.format === 'reel'} pieces={post.pieces} />
    <span>{post.name}</span>
  </span>
)

/** Cuándo salió o cuándo saldrá. */
export const showWhen = (post: { publishedAt: string | null; scheduledAt: string | null }) => {
  const at = post.publishedAt ?? post.scheduledAt
  return at ? showSlot(at) : 'Sin fecha'
}
