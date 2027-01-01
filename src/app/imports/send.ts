import type { PickedFile } from '../../ui'
import { api, ApiError } from '../api'
import { isMedia, uploadMedia } from '../posts/upload'
import type { Arrived, ImportDetail } from './types'

export type Sending = { done: number; total: number; ignored: number }

/** Subidas a la vez: más no va más rápido y puede cortar las conexiones lentas. */
const AT_ONCE = 3

type Sent = { path: string; media?: string; problem?: string }

/** Sube las fotos y los videos, varios a la vez. */
async function sendMedia(media: PickedFile[], ignored: number, onProgress: (state: Sending) => void, signal: AbortSignal) {
  const state = { done: 0, total: media.length, ignored }
  onProgress({ ...state })
  const sent: Sent[] = []
  const queue = [...media]
  const work = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const { file, path } = next
      try {
        sent.push({ path, media: (await uploadMedia(file, () => {}, signal)).id })
      } catch (error) {
        if (!(error instanceof ApiError) || signal.aborted || error.status === 401) throw error
        // Un archivo que falla no detiene la carga: su fila dice por qué.
        sent.push({ path, problem: error.message })
      }
      state.done++
      onProgress({ ...state })
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, work))
  if (signal.aborted) throw new ApiError(0, 'Carga cancelada.')
  return sent
}

/** Sube fotos y videos a la carga de un calendario. Las fechas salen de él, así que un Excel no hace falta. */
export async function sendPieces(id: string, files: PickedFile[], onProgress: (state: Sending) => void, signal: AbortSignal) {
  const media = files.filter(({ file }) => isMedia(file.name))
  if (!media.length) throw new ApiError(0, 'Ahí no hay imágenes ni videos para cargar.')
  if (media.length > 1000) throw new ApiError(0, 'Son más de 1,000 archivos. Súbelos en dos partes.')
  const sent = await sendMedia(media, files.length - media.length, onProgress, signal)
  return api<ImportDetail & { arrived: Arrived }>('POST', `/imports/${id}/files`, { files: sent })
}

/** Sube una carpeta: primero el Excel, que es lo que se comprueba más rápido, y después cada archivo. */
export async function sendFolder(files: PickedFile[], onProgress: (state: Sending) => void, signal: AbortSignal) {
  const sheets = files.filter(({ file }) => /\.xlsx$/i.test(file.name))
  const media = files.filter(({ file }) => isMedia(file.name))
  if (sheets.length > 1) {
    throw new ApiError(0, `Hay ${sheets.length} archivos de Excel. Deja solo uno en la carpeta.`)
  }
  if (!sheets.length && !media.length) {
    const old = files.some(({ file }) => /\.(xls|csv|ods)$/i.test(file.name))
    throw new ApiError(
      0,
      old ? 'Guarda la hoja como .xlsx y vuelve a cargarla.' : 'Ahí no hay un Excel, imágenes ni videos para cargar.',
    )
  }
  if (media.length > 1000) throw new ApiError(0, 'Son más de 1,000 archivos. Divide la carga en dos.')

  const root = files[0]!.path.includes('/') ? files[0]!.path.split('/')[0]! : (sheets[0]?.file.name ?? 'Archivos sueltos')
  const { id } = await api<{ id: string }>('POST', '/imports', { name: root })
  try {
    const [sheet] = sheets
    if (sheet) await api('PUT', `/imports/${id}/sheet?name=${encodeURIComponent(sheet.file.name)}`, sheet.file)

    const sent = await sendMedia(media, files.length - media.length - sheets.length, onProgress, signal)
    await api('POST', `/imports/${id}/files`, { files: sent, sheetPath: sheet?.path ?? null })
    return id
  } catch (error) {
    // Una carga a medias no sirve de nada.
    await api('DELETE', `/imports/${id}`).catch(() => {})
    throw error
  }
}
