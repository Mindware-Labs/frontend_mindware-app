import { AlignLeft, ArrowLeft, ArrowRight, CalendarClock, Check as CheckIcon, CircleCheck, Clock, FolderTree, MousePointerClick, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import {
  Button,
  DateField,
  DropZone,
  FileButton,
  IconButton,
  Modal,
  Notice,
  Panel,
  PostPreview,
  SelectField,
  TextArea,
  TextField,
  TimeField,
  today,
} from '../../ui'
import { ApiError } from '../api'
import { dayOf, momentAt, showClock, showLongDay, showSlot, timeOf } from '../dates'
import { useSubmit } from '../hooks'
import { formats, forPreview, isTall, thumbUrl, useCampaigns, type Check } from '../posts/post'
import { CheckList, InteractionField, isVideo, types } from '../posts/PostForm'
import { MEDIA_TYPES, uploadMedia } from '../posts/upload'
import { usePulse } from '../pulse'
import css from './Imports.module.css'
import type { Row } from './types'

const NONE = 'ninguna'

/** Una fila: lo que se publicará y lo del equipo y, a la derecha, cómo se verá en Instagram mientras se cambia. */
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
  const { username } = usePulse()
  const campaigns = useCampaigns().filter(({ state }) => state !== 'cerrada')
  const [values, setValues] = useState({
    code: row.code,
    title: row.title,
    caption: row.caption,
    format: row.format,
    campaign: row.campaign,
    alt: row.alt,
    interaction: row.interaction,
    note: row.note,
  })
  const [day, setDay] = useState(row.scheduledAt ? dayOf(row.scheduledAt) : '')
  const startDay = row.scheduledAt ? dayOf(row.scheduledAt) : ''
  const startTime = row.scheduledAt ? timeOf(row.scheduledAt) : ''
  // La hora que propuso la app no llena el campo: se confirma o se elige otra. Una que ya pasó no se propone.
  const [proposed] = useState(() => row.proposed && !row.targetId && !!row.scheduledAt && new Date(row.scheduledAt) > new Date())
  const [time, setTime] = useState(proposed ? '' : startTime)
  const pending = proposed && !time && !!day
  const clock = useRef<HTMLDivElement>(null)
  const [media, setMedia] = useState(row.media)
  // La pieza que se ve. Sus acciones van debajo.
  const [at, setAt] = useState(0)
  const [sending, setSending] = useState<Record<string, number>>({})
  const [failed, setFailed] = useState<string[]>([])
  const set = (part: Partial<typeof values>) => setValues((now) => ({ ...now, ...part }))

  const going = Object.values(sending)
  const uploading = going.length > 0
  const done = going.reduce((sum, progress) => sum + progress, 0) / (going.length || 1)
  const index = Math.min(at, Math.max(media.length - 1, 0))
  const piece = media[index]
  const format = values.format ?? (media.length > 1 ? 'carrusel' : piece?.kind === 'video' ? 'reel' : 'imagen')
  const single = format !== 'carrusel'
  const story = format === 'historia'
  const accept = values.format ? types[format].accept : MEDIA_TYPES
  const moved = media.map(({ id }) => id).join() !== row.media.map(({ id }) => id).join()
  const redated = day !== startDay || (!pending && time !== startTime)
  // Cada aviso va junto a lo que lo arregla, y se quita al cambiarlo: al guardar se revisa otra vez.
  const changed: Record<string, boolean> = {
    media: moved || values.format !== row.format,
    scheduledAt: redated,
    format: values.format !== row.format,
    caption: values.caption !== row.caption,
    interaction: values.interaction !== row.interaction,
    campaign: values.campaign !== row.campaign,
    code: values.code !== row.code,
    note: values.note !== row.note,
  }
  const about = (...fields: string[]) => row.issues.filter(({ field, message }) => fields.includes(field) && !changed[field] && !(proposed && message.startsWith('Sin hora:')))
  const places = ['caption', 'alt', 'interaction', 'scheduledAt', 'format', 'media', 'campaign', 'title', 'code', 'note']
  const others = row.issues.filter(({ field }) => !places.includes(field))
  const pieceChecks: Check[] = about('media')
  if (changed.media && single && media.length > 1) {
    pieceChecks.push({ blocks: true, field: 'media', message: 'Este formato lleva una sola pieza. Elimina las demás o elige carrusel.' })
  }
  if (changed.media && !single && media.length === 1) {
    pieceChecks.push({ blocks: true, field: 'media', message: 'Un carrusel lleva al menos 2 piezas.' })
  }

  const form = useSubmit(async () => {
    const changes: Record<string, unknown> = {}
    // Una historia no lleva texto, y lo demás no lleva interacción.
    const kept = story ? { ...values, caption: '', alt: '' } : { ...values, interaction: '' }
    for (const [key, value] of Object.entries(kept)) if (value !== row[key as keyof typeof kept]) changes[key] = value
    const moment = day && time ? momentAt(day, time) : null
    const before = row.scheduledAt && new Date(row.scheduledAt).toISOString()
    // Una fecha del Excel que no se entendió sigue siendo un error hasta que se elige otra.
    // Confirmar la propuesta se guarda aunque la hora sea la misma.
    if (!pending && (moment !== before || proposed) && (moment || row.scheduledAt)) changes.scheduledAt = moment
    if (moved) changes.media = media.map(({ id }) => id)
    if (Object.keys(changes).length) await onSave(changes)
    else onClose()
  })

  /** Con `old`, la nueva ocupa el sitio de esa pieza. */
  const upload = (files: File[], old?: string) => {
    // Al soltar un archivo, el navegador no comprueba su tipo.
    const wrong = (file: File) => values.format !== null && (format === 'reel' ? !isVideo(file) : format === 'imagen' && isVideo(file))
    setFailed(
      files.filter(wrong).map(({ name }) => `${name}: ${format === 'reel' ? 'un reel lleva un video, no una imagen.' : 'este formato no admite video.'}`),
    )
    for (const file of files.filter((file) => !wrong(file))) {
      const key = crypto.randomUUID()
      setSending((all) => ({ ...all, [key]: 0 }))
      void uploadMedia(file, (progress) => setSending((all) => ({ ...all, [key]: progress })))
        .then(
          (next) =>
            setMedia((all) => {
              if (all.some(({ id }) => id === next.id)) return all
              const place = all.findIndex(({ id }) => id === old)
              return place < 0 ? [...all, next] : all.with(place, next)
            }),
          (error: ApiError) => setFailed((all) => [...all, error.message]),
        )
        .finally(() => setSending(({ [key]: _, ...rest }) => rest))
    }
  }
  const move = (to: number) => {
    setMedia(media.toSpliced(index, 1).toSpliced(to, 0, piece!))
    setAt(to)
  }
  const what = piece?.kind === 'video' ? 'video' : 'imagen'

  return (
    <Modal
      eyebrow="Carga masiva"
      open={open}
      onClose={onClose}
      busy={form.busy}
      size="xl"
      stage={format}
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
          <Button type="submit" form={id} variant="primary" loading={form.busy} disabled={uploading || (pending ? day !== startDay : !!day !== !!time)}>
            {row.plannedId ? 'Guardar cambios' : 'Guardar fila'}
          </Button>
        </>
      }
    >
      <form id={id} className={css.rowSheet} data-tall={isTall(format) || undefined} noValidate onSubmit={form.submit}>
        <div className={css.form}>
          {form.general && <Notice tone="danger" title={form.general} />}
          <CheckList checks={others} />
          {story ? (
            <Panel icon={MousePointerClick} title="Interacción">
              <div className={css.form}>
                <InteractionField value={values.interaction} onChange={(interaction) => set({ interaction })} />
                <CheckList checks={about('interaction')} />
              </div>
            </Panel>
          ) : (
            <Panel icon={AlignLeft} title="Texto">
              <div className={css.form}>
                <TextArea
                  label="Texto de la publicación"
                  limit={2200}
                  value={values.caption}
                  onChange={(event) => set({ caption: event.target.value })}
                />
                {format !== 'reel' && (
                  <TextField
                    label={single ? 'Texto alternativo' : 'Texto alternativo de la primera imagen'}
                    placeholder="Describe la imagen para quien no puede verla"
                    optional
                    maxLength={1000}
                    value={values.alt}
                    onChange={(event) => set({ alt: event.target.value })}
                  />
                )}
                <CheckList checks={about('caption', 'alt')} />
              </div>
            </Panel>
          )}
          <Panel icon={CalendarClock} title={row.targetId ? 'Formato' : 'Fecha y formato'}>
            <div className={css.form}>
              <div className={css.pair}>
                {!row.targetId && (
                  <>
                    <DateField label="Día" value={day} min={today()} onChange={setDay} error={form.of('at')} />
                    <div ref={clock}>
                      <TimeField label="Hora" initial={startTime || undefined} value={time} onChange={setTime} />
                    </div>
                  </>
                )}
                <SelectField label="Formato" value={values.format ?? ''} options={formats} onChange={(next) => set({ format: next })} />
              </div>
              {proposed && day && (
                <div className={css.proposal} data-done={!pending || undefined} role="status">
                  <span aria-hidden>{pending ? <Clock size={18} /> : <CircleCheck size={18} />}</span>
                  <div>
                    <p>{pending ? 'Hora propuesta' : time === startTime ? 'Hora confirmada' : 'Hora elegida'}</p>
                    <strong>
                      {showLongDay(day)}, {showClock(time || startTime)}
                    </strong>
                    {(!pending || day !== startDay) && (
                      <p>{pending ? 'Confírmala para guardar el nuevo día.' : 'Queda guardada al pulsar «Guardar».'}</p>
                    )}
                  </div>
                  <div>
                    <Button
                      size="sm"
                      onClick={() => {
                        const field = clock.current?.querySelector<HTMLElement>('[role=combobox]')
                        field?.focus()
                        field?.click()
                      }}
                    >
                      Elegir otra
                    </Button>
                    {pending && (
                      <Button size="sm" icon={CheckIcon} onClick={() => setTime(startTime)}>
                        Confirmar hora
                      </Button>
                    )}
                  </div>
                </div>
              )}
              <CheckList checks={about('scheduledAt', 'format')} />
            </div>
          </Panel>
          <Panel icon={FolderTree} title="Solo para el equipo">
            <div className={css.form}>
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
              <TextArea label="Nota interna" optional value={values.note} onChange={(event) => set({ note: event.target.value })} />
              <CheckList checks={about('campaign', 'title', 'code', 'note')} />
            </div>
          </Panel>
        </div>
        <aside className={css.look} aria-label="Cómo se verá">
          <PostPreview
            username={username}
            caption={values.caption}
            interaction={values.interaction}
            format={format}
            pieces={forPreview(media).map((item, place) => (place ? item : { ...item, alt: values.alt }))}
            cover={thumbUrl(row.cover) ?? undefined}
            at={index}
            onAt={setAt}
            busy={uploading ? (done < 1 ? `Subiendo ${Math.round(done * 100)} %` : 'Preparando') : undefined}
          />
          {piece ? (
            <div className={css.tools}>
              <FileButton icon={RefreshCw} accept={accept} loading={uploading} onPick={(file) => upload([file], piece.id)}>
                {`Cambiar ${what}`}
              </FileButton>
              <Button icon={Trash2} disabled={uploading} onClick={() => setMedia(media.filter(({ id }) => id !== piece.id))}>
                Eliminar
              </Button>
              {(!single || media.length > 1) && (
                <div className={css.shift} role="group" aria-label="Mover la pieza en el carrusel">
                  <IconButton icon={ArrowLeft} label="Mover antes" disabled={index === 0} onClick={() => move(index - 1)} />
                  <span aria-hidden>Mover</span>
                  <IconButton icon={ArrowRight} label="Mover después" disabled={index === media.length - 1} onClick={() => move(index + 1)} />
                </div>
              )}
              {!single && (
                <FileButton icon={Plus} accept={accept} loading={uploading} onPick={(file) => upload([file])}>
                  Añadir
                </FileButton>
              )}
            </div>
          ) : (
            !uploading && (
              <DropZone
                compact
                multiple={!single}
                title={types[format].empty}
                accept={accept}
                onFiles={(files) => upload(files.map(({ file }) => file))}
              />
            )
          )}
          {failed.map((message) => (
            <Notice key={message} tone="danger" title={message} />
          ))}
          <CheckList checks={pieceChecks} />
        </aside>
      </form>
    </Modal>
  )
}
