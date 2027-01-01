import { CircleDashed, GalleryHorizontal, Image, Play } from 'lucide-react'
import type { PostStatus, PreviewPiece, SelectOption } from '../../ui'
import { useLoad } from '../hooks'
import { api } from '../api'
import { serverUrl } from '../server'

export type Format = 'imagen' | 'carrusel' | 'reel' | 'historia'

export type Piece = {
  id: string
  kind: 'imagen' | 'video'
  width: number
  height: number
  durationMs: number | null
  name: string
  alt: string
  hasThumb: boolean
}

/** Lo que Instagram rechazaría, o convendría mejorar. */
export type Check = { blocks: boolean; field: string; message: string }

export type Comment = { id: string; authorId: string; author: string; body: string; returned: boolean; createdAt: string }

export type Change = { before: Record<string, unknown> | null; after: Record<string, unknown> | null }

export type Post = {
  id: string
  name: string
  title: string
  format: Format
  caption: string
  /** Encuesta, pregunta o enlace de una historia. Si la lleva, la publica una persona. */
  interaction: string
  note: string
  campaignId: string | null
  campaign: string | null
  scheduledAt: string | null
  status: PostStatus
  aiUsed: boolean
  version: number
  revision: number
  attempts: number
  /** Está saliendo en este momento: no se puede tocar. */
  leaving: boolean
  media: Piece[]
  cover: Piece | null
  checks: Check[]
  twins: { id: string; name: string; format: Format; status: PostStatus; at: string | null; same: boolean }[]
  comments: Comment[]
  /** Desde la última revisión. */
  changes: Change | null
  author: string
  authorId: string
  createdAt: string
  submittedAt: string | null
  submittedBy: string | null
  approvedAt: string | null
  approvedBy: string | null
  publishedAt: string | null
  nextAttemptAt: string | null
  failure: string | null
  /** Se atrasó y espera que alguien decida. */
  needsDecision: boolean
  permalink: string | null
}

export type PostSummary = {
  id: string
  name: string
  format: Format
  status: PostStatus
  version: number
  scheduledAt: string | null
  publishedAt: string | null
  updatedAt: string
  campaignId: string | null
  campaign: string | null
  authorId: string
  author: string
  thumb: string | null
  pieces: number
  interaction: string
  failure: string | null
  needsDecision: boolean
  permalink: string | null
}

export type Outcome = { id: string; name: string; ok: boolean; message?: string; repeated: boolean }

export const formats: (SelectOption<Format> & { icon: typeof Image })[] = [
  { value: 'imagen', label: 'Imagen', icon: Image },
  { value: 'carrusel', label: 'Carrusel', icon: GalleryHorizontal },
  { value: 'reel', label: 'Reel', icon: Play },
  { value: 'historia', label: 'Historia', icon: CircleDashed },
]
export const formatOf = (format: Format) => formats.find(({ value }) => value === format)!
export const formatName = (format: Format) => formatOf(format).label

/** En vertical, 9:16. */
export const isTall = (format: Format) => format === 'reel' || format === 'historia'

type Story = Pick<Post, 'format' | 'interaction'>
/** Instagram no deja poner encuestas, preguntas ni enlaces desde una app: esa historia la publica una persona. */
export const isByHand = ({ format, interaction }: Story) => format === 'historia' && interaction.trim() !== ''
/** Ya llegó la hora de publicarla a mano. */
export const isHandDue = (post: Story & Pick<Post, 'status' | 'scheduledAt'>) =>
  isByHand(post) && post.status === 'programada' && !!post.scheduledAt && new Date(post.scheduledAt) <= new Date()

/** Una historia se ve 24 horas en Instagram. */
export const isGone = ({ format, publishedAt }: Pick<Post, 'format' | 'publishedAt'>) =>
  format === 'historia' && !!publishedAt && Date.now() - Date.parse(publishedAt) > 86_400_000
/** Dónde verla, si todavía se puede. */
export const liveLink = (post: Pick<Post, 'format' | 'publishedAt' | 'permalink'>) => (isGone(post) ? null : post.permalink)

export const mediaUrl = (id: string) => serverUrl(`/media/${id}`)
/** La misma pieza, para guardarla en el teléfono o la computadora. */
export const downloadUrl = (id: string) => `${mediaUrl(id)}?descargar`
export const thumbUrl = (id?: string | null) => (id ? serverUrl(`/media/${id}/thumb`) : null)
export const pieceThumb = (piece: Piece) => (piece.hasThumb ? thumbUrl(piece.id) : null)

export const forPreview = (pieces: Piece[]): PreviewPiece[] =>
  pieces.map((piece) => ({
    id: piece.id,
    src: mediaUrl(piece.id),
    poster: pieceThumb(piece) ?? undefined,
    video: piece.kind === 'video',
    alt: piece.alt,
    ratio: piece.width / piece.height,
  }))

export const postUrl = (id: string) => `/publicaciones/${id}`

/** Se abre en un modal, sobre la pantalla en la que se esté. */
export const editPostUrl = (id: string) => `/publicaciones/${id}/editar`

/** Dirección para crear una publicación que ya sabe algo de sí misma. */
export const newPostUrl = (known: { dia?: string; hora?: string; campana?: string | null; formato?: string | null; plan?: string } = {}) => {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(known)) if (value) query.set(key, value)
  return `/publicaciones/nueva${query.size ? `?${query}` : ''}`
}

/** Convierte una selección de filtros en la dirección que entiende el backend. */
export const withQuery = (path: string, values: Record<string, string | boolean | undefined | null>) => {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(values)) if (value) query.set(key, String(value))
  return query.size ? `${path}?${query}` : path
}

export type CampaignName = { id: string; name: string; state: string }

/** Campañas y personas para los filtros y formularios. */
export const useCampaigns = () => useLoad(() => api<CampaignName[]>('GET', '/campaigns')).data ?? []
export const usePeople = () =>
  useLoad(async () => (await api<{ members: { id: string; name: string; active: boolean }[] }>('GET', '/team')).members).data ?? []
