import { ApiError, sessionEnded } from '../api'
import { credentials, serverUrl } from '../server'
import type { Piece } from './post'

/** Lo que se puede elegir. El backend mira el contenido, no el nombre. */
export const MEDIA_TYPES = 'image/jpeg,image/png,image/webp,video/mp4,video/quicktime,.jpg,.jpeg,.png,.webp,.mp4,.mov'
export const isMedia = (name: string) => /\.(jpe?g|png|webp|mp4|mov|m4v|heic|heif|avif|gif|bmp|tiff?)$/i.test(name)

/** Sube un archivo y dice cuánto va. `fetch` no informa del avance de una subida. */
export function uploadMedia(file: File, onProgress: (done: number) => void, signal?: AbortSignal): Promise<Piece> {
  return new Promise<Piece>((done, fail) => {
    const request = new XMLHttpRequest()
    request.open('POST', serverUrl(`/media?name=${encodeURIComponent(file.name)}`))
    request.withCredentials = true
    request.responseType = 'json'
    request.upload.onprogress = (event) => event.lengthComputable && onProgress(event.loaded / event.total)
    request.onerror = () => fail(new ApiError(0, `No se pudo subir ${file.name}. Revisa tu conexión.`))
    request.onabort = () => fail(new ApiError(0, 'Subida cancelada.'))
    request.onload = () => {
      if (request.status < 300) return done(request.response as Piece)
      if (request.status === 401) sessionEnded()
      fail(new ApiError(request.status, request.response?.message ?? `No se pudo subir ${file.name}.`))
    }
    signal?.addEventListener('abort', () => request.abort())
    request.send(file)
  }).then(async (piece) => {
    // Sin miniatura, un video se ve igual: solo le falta la imagen en las listas.
    if (piece.kind === 'video' && !piece.hasThumb) {
      const saved = await saveFrame(file, piece.id).catch(() => false)
      return { ...piece, hasThumb: saved }
    }
    return piece
  })
}

/** Toma un cuadro del video y lo guarda como miniatura. */
async function saveFrame(file: File, id: string) {
  const video = document.createElement('video')
  const url = URL.createObjectURL(file)
  try {
    video.muted = true
    video.preload = 'auto'
    video.src = url
    await when(video, 'loadeddata')
    video.currentTime = Math.min(1, video.duration / 2)
    await when(video, 'seeked')
    const canvas = document.createElement('canvas')
    canvas.width = Math.min(720, video.videoWidth)
    canvas.height = Math.round((canvas.width / video.videoWidth) * video.videoHeight)
    canvas.getContext('2d')!.drawImage(video, 0, 0, canvas.width, canvas.height)
    const frame = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.85))
    if (!frame) return false
    return (await fetch(serverUrl(`/media/${id}/thumb`), { method: 'PUT', body: frame, credentials })).ok
  } finally {
    URL.revokeObjectURL(url)
  }
}

const when = (video: HTMLVideoElement, event: string) =>
  new Promise<void>((done, fail) => {
    const timer = setTimeout(() => fail(new Error('El navegador no pudo leer el video')), 8000)
    video.addEventListener(event, () => (clearTimeout(timer), done()), { once: true })
    video.addEventListener('error', () => (clearTimeout(timer), fail(new Error('Video no compatible'))), { once: true })
  })
