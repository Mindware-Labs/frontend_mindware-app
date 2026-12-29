import type { PostStatus } from '../ui'

/** Contenido de ejemplo. No son publicaciones reales. */
export type SamplePost = {
  id: string
  title: string
  format: string
  date: string
  status: PostStatus
}

export const samplePosts: SamplePost[] = [
  { id: 'p1', title: 'Convertimos ideas en software real', format: 'Imagen', date: '2027-01-04T09:00', status: 'aprobada' },
  { id: 'p2', title: 'Tu Excel ya es un sistema', format: 'Carrusel', date: '2027-01-06T12:30', status: 'programada' },
  { id: 'p3', title: 'Cómo dibujamos un cerebro con partículas', format: 'Reel', date: '2027-01-08T18:00', status: 'borrador' },
  { id: 'p4', title: 'Pedidos que se pierden en WhatsApp', format: 'Carrusel', date: '2027-01-11T09:00', status: 'fallida' },
  { id: 'p5', title: 'Qué preguntar antes de pedir una app', format: 'Imagen', date: '2027-01-13T12:30', status: 'en_revision' },
]

const formatter = new Intl.DateTimeFormat('es-DO', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
})

export const showDate = (date: string) => formatter.format(new Date(date))
