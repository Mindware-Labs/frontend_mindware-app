import { FolderOpen, Upload } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'
import { Button } from './Button'
import { ConfirmModal } from './Modal'
import css from './DropZone.module.css'

/** `path` incluye las carpetas: «2027-01/01-ideas/1.png». */
export type PickedFile = { file: File; path: string }

/** Archivos que el sistema deja en las carpetas y nadie quiso subir. */
const isJunk = (name: string) => name.startsWith('.') || name.startsWith('~$') || /^(thumbs\.db|desktop\.ini)$/i.test(name)

async function walk(entry: FileSystemEntry, folder = ''): Promise<PickedFile[]> {
  const path = folder + entry.name
  if (entry.isFile) {
    return [{ file: await new Promise<File>((done, fail) => (entry as FileSystemFileEntry).file(done, fail)), path }]
  }
  const reader = (entry as FileSystemDirectoryEntry).createReader()
  const found: PickedFile[] = []
  // El navegador entrega las carpetas grandes por partes.
  for (;;) {
    const entries = await new Promise<FileSystemEntry[]>((done, fail) => reader.readEntries(done, fail))
    if (!entries.length) return found
    for (const child of entries) found.push(...(await walk(child, `${path}/`)))
  }
}

const amount = (count: number, one: string, many: string) => `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`

/** Nombre de la carpeta y lo que lleva: «40 imágenes, 2 videos y 1 Excel». */
function describe(files: PickedFile[]) {
  const names = [...new Set(files.filter(({ path }) => path.includes('/')).map(({ path }) => path.split('/')[0]!))]
  const count = (pattern: RegExp) => files.filter(({ file }) => pattern.test(file.name)).length
  const images = count(/\.(jpe?g|png|webp|heic|heif|avif|gif|bmp|tiff?)$/i)
  const videos = count(/\.(mp4|mov|m4v)$/i)
  const sheets = count(/\.xlsx$/i)
  const others = files.length - images - videos - sheets
  const parts = [
    images && amount(images, 'imagen', 'imágenes'),
    videos && amount(videos, 'video', 'videos'),
    sheets && `${sheets} Excel`,
    others && amount(others, 'archivo de otro tipo', 'archivos de otro tipo'),
  ].filter(Boolean)
  return {
    title: names.length === 1 ? `¿Subir la carpeta «${names[0]}»?` : `¿Subir ${names.length} carpetas?`,
    content: new Intl.ListFormat('es').format(parts as string[]),
  }
}

/** Zona para soltar archivos. Con `folder` acepta también carpetas completas, y pregunta antes de subirlas. */
export function DropZone({
  title,
  hint,
  accept,
  folder = false,
  multiple = true,
  compact = false,
  disabled = false,
  onFiles,
}: {
  title: string
  hint?: string
  accept: string
  folder?: boolean
  multiple?: boolean
  compact?: boolean
  disabled?: boolean
  onFiles: (files: PickedFile[]) => void
}) {
  const files = useRef<HTMLInputElement>(null)
  const folders = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  // Se conserva al cerrar, para que la ventana no se vacíe mientras se va.
  const [waiting, setWaiting] = useState<PickedFile[]>([])
  const [asking, setAsking] = useState(false)

  const give = (found: PickedFile[]) => {
    const clean = found.filter(({ file }) => !isJunk(file.name))
    if (!clean.length) return
    if (folder && clean.some(({ path }) => path.includes('/'))) {
      setWaiting(clean)
      setAsking(true)
    } else onFiles(multiple ? clean : clean.slice(0, 1))
  }

  const drop = async (event: DragEvent) => {
    event.preventDefault()
    setOver(false)
    if (disabled) return
    // Hay que pedirlos ya: al terminar el evento, el navegador los retira.
    const entries = [...event.dataTransfer.items].map((item) => item.webkitGetAsEntry()).filter((entry) => entry !== null)
    const found = await Promise.all(entries.filter((entry) => folder || entry.isFile).map((entry) => walk(entry)))
    give(found.flat())
  }

  const pick = (input: HTMLInputElement) => {
    give([...(input.files ?? [])].map((file) => ({ file, path: file.webkitRelativePath || file.name })))
    input.value = ''
  }

  const about = describe(waiting)

  return (
    <div
      className={css.zone}
      data-over={over || undefined}
      data-compact={compact || undefined}
      aria-disabled={disabled || undefined}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return
        event.preventDefault()
        setOver(!disabled)
      }}
      onDragLeave={(event) => !event.currentTarget.contains(event.relatedTarget as Node) && setOver(false)}
      onDrop={(event) => void drop(event)}
    >
      <div>
        <strong>{title}</strong>
        {hint && <p>{hint}</p>}
      </div>
      <div className={css.actions}>
        {folder && (
          <Button icon={FolderOpen} disabled={disabled} onClick={() => folders.current?.click()}>
            Elegir carpeta
          </Button>
        )}
        <Button icon={Upload} disabled={disabled} onClick={() => files.current?.click()}>
          {multiple ? 'Elegir archivos' : 'Elegir archivo'}
        </Button>
      </div>
      <input ref={files} type="file" hidden accept={accept} multiple={multiple} onChange={(event) => pick(event.target)} />
      {folder && (
        <input
          ref={(node) => {
            folders.current = node
            node?.setAttribute('webkitdirectory', '')
          }}
          type="file"
          hidden
          multiple
          onChange={(event) => pick(event.target)}
        />
      )}
      {folder && (
        <ConfirmModal
          eyebrow="Subir carpeta"
          tone="primary"
          icon={FolderOpen}
          open={asking}
          onClose={() => setAsking(false)}
          title={about.title}
          description={`Lleva ${about.content}. Hazlo solo si confías en esta carpeta: sus archivos se suben a la app y los verá todo el equipo.`}
          confirmLabel="Subir carpeta"
          onConfirm={() => {
            setAsking(false)
            onFiles(waiting)
          }}
        />
      )}
    </div>
  )
}
