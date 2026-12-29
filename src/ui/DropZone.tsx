import { FolderOpen, Upload } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'
import { Button } from './Button'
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

/** Zona para soltar archivos. Con `folder` acepta también carpetas completas. */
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

  const give = (found: PickedFile[]) => {
    const clean = found.filter(({ file }) => !isJunk(file.name))
    if (clean.length) onFiles(multiple ? clean : clean.slice(0, 1))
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
    </div>
  )
}
