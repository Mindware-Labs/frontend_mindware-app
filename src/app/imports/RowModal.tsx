import { useId, useState } from 'react'
import { Button, DateField, DropZone, MediaStrip, Modal, Notice, SelectField, TextArea, TextField, TimeField, today } from '../../ui'
import { ApiError } from '../api'
import { dayOf, momentAt, showSlot, timeOf } from '../dates'
import { useSubmit } from '../hooks'
import { formats, pieceThumb, useCampaigns } from '../posts/post'
import { CheckList } from '../posts/PostForm'
import { MEDIA_TYPES, uploadMedia } from '../posts/upload'
import css from './Imports.module.css'
import type { Row } from './types'

const NONE = 'ninguna'

/** Corrige una fila sin volver al Excel. */
export function RowModal({
  row,
  open,
  onClose,
  onSave,
}: {
  row: Row
  open: boolean
  onClose: () => void
  onSave: (changes: Record<string, unknown>) => Promise<void>
}) {
  const id = useId()
  const campaigns = useCampaigns().filter(({ state }) => state !== 'cerrada')
  const [values, setValues] = useState({
    code: row.code,
    title: row.title,
    caption: row.caption,
    format: row.format,
    campaign: row.campaign,
    alt: row.alt,
    note: row.note,
  })
  const [day, setDay] = useState(row.scheduledAt ? dayOf(row.scheduledAt) : '')
  const [time, setTime] = useState(row.scheduledAt ? timeOf(row.scheduledAt) : '')
  const [media, setMedia] = useState(row.media)
  const [uploads, setUploads] = useState<{ id: string; name: string; progress: number; error?: string }[]>([])
  const set = (part: Partial<typeof values>) => setValues((now) => ({ ...now, ...part }))
  const uploading = uploads.some(({ error }) => !error)

  const form = useSubmit(async () => {
    const changes: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(values)) if (value !== row[key as keyof typeof values]) changes[key] = value
    const at = day && time ? momentAt(day, time) : null
    const before = row.scheduledAt && new Date(row.scheduledAt).toISOString()
    // Una fecha del Excel que no se entendió sigue siendo un error hasta que se elige otra.
    if (at !== before && (at || row.scheduledAt)) changes.scheduledAt = at
    if (media.map((piece) => piece.id).join() !== row.media.map((piece) => piece.id).join()) changes.media = media.map((piece) => piece.id)
    if (Object.keys(changes).length) await onSave(changes)
    else onClose()
  })

  const upload = (file: File) => {
    const key = crypto.randomUUID()
    const update = (part: object) => setUploads((all) => all.map((item) => (item.id === key ? { ...item, ...part } : item)))
    setUploads((all) => [...all, { id: key, name: file.name, progress: 0 }])
    void uploadMedia(file, (progress) => update({ progress })).then(
      (piece) => {
        setUploads((all) => all.filter((item) => item.id !== key))
        setMedia((all) => (all.some((other) => other.id === piece.id) ? all : [...all, piece]))
      },
      (error: ApiError) => update({ error: error.message }),
    )
  }

  return (
    <Modal
      eyebrow="Carga masiva"
      open={open}
      onClose={onClose}
      busy={form.busy}
      size="lg"
      title={row.plannedId ? `${row.code} ${row.title}` : `Fila ${row.code}`}
      description={
        row.targetId
          ? `Su publicación ya existe y se actualizará. ${row.scheduledAt ? `Sale el ${showSlot(row.scheduledAt)}` : 'No tiene fecha'}; eso se cambia en ella.`
          : undefined
      }
      footer={
        <>
          <Button disabled={form.busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form={id} variant="primary" loading={form.busy} disabled={uploading || !!day !== !!time}>
            Guardar fila
          </Button>
        </>
      }
    >
      <form id={id} className={css.form} noValidate onSubmit={form.submit}>
        <CheckList checks={row.issues} />
        <TextArea
          label="Texto de la publicación"
          limit={2200}
          value={values.caption}
          onChange={(event) => set({ caption: event.target.value })}
        />
        <div className={css.pair}>
          {!row.targetId && (
            <>
              <DateField label="Día" value={day} min={today()} onChange={setDay} error={form.of('at')} />
              <TimeField label="Hora" value={time} onChange={setTime} />
            </>
          )}
          <SelectField label="Formato" value={values.format ?? ''} options={formats} onChange={(format) => set({ format })} />
        </div>
        {(media.length > 0 || uploads.length > 0) && (
          <MediaStrip
            label="Piezas"
            items={[
              ...media.map((piece) => ({ id: piece.id, name: piece.name, src: pieceThumb(piece), video: piece.kind === 'video' })),
              ...uploads,
            ]}
            onMove={(from, to) => {
              if (from < media.length && to < media.length) setMedia(media.toSpliced(from, 1).toSpliced(to, 0, media[from]!))
            }}
            onRemove={(gone) => {
              setMedia(media.filter((piece) => piece.id !== gone))
              setUploads((all) => all.filter((item) => item.id !== gone))
            }}
          />
        )}
        <DropZone
          compact
          title={media.length ? 'Añade otra pieza' : 'Suelta aquí la imagen o el video'}
          accept={MEDIA_TYPES}
          onFiles={(files) => files.forEach(({ file }) => upload(file))}
        />
        <div className={css.pair}>
          {!row.plannedId && <TextField label="Código" value={values.code} onChange={(event) => set({ code: event.target.value })} />}
          <TextField label="Título interno" optional maxLength={110} value={values.title} onChange={(event) => set({ title: event.target.value })} />
          <SelectField
            label="Campaña"
            value={values.campaign ? (campaigns.find(({ name }) => name.toLowerCase() === values.campaign.toLowerCase())?.name ?? '') : NONE}
            placeholder={values.campaign ? `«${values.campaign}» no existe` : undefined}
            options={[{ value: NONE, label: 'Sin campaña' }, ...campaigns.map(({ name }) => ({ value: name, label: name }))]}
            onChange={(name) => set({ campaign: name === NONE ? '' : name })}
          />
        </div>
        <TextField
          label="Texto alternativo"
          hint="Describe la primera imagen para quien no puede verla."
          optional
          maxLength={1000}
          value={values.alt}
          onChange={(event) => set({ alt: event.target.value })}
        />
        <TextArea label="Nota interna" optional value={values.note} onChange={(event) => set({ note: event.target.value })} />
        {form.general && <Notice tone="danger" title={form.general} />}
      </form>
    </Modal>
  )
}
