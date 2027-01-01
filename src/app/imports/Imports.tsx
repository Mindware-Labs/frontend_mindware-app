import { CalendarDays, CircleCheck, FileSpreadsheet, FolderUp, RotateCcw, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router'
import { Badge, DropZone, EmptyState, Notice, Segmented, Slide, Table, useToast, type PickedFile } from '../../ui'
import { api } from '../api'
import { showMoment } from '../dates'
import { useLoad } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { MEDIA_TYPES } from '../posts/upload'
import { FolderGuide, NamesGuide } from './FileGuide'
import { FromCalendar } from './FromCalendar'
import css from './Imports.module.css'
import { askAhead, useLeaving } from './open'
import { sendFolder } from './send'
import type { CalendarChoice, Import } from './types'
import { SendingPanel, useSending } from './useSending'

export function Imports() {
  const navigate = useNavigate()
  const toast = useToast()
  const { data, error, reload } = useLoad(() => api<Import[]>('GET', '/imports'))
  const calendars = useLoad(() => api<CalendarChoice[]>('GET', '/imports/calendars'))
  const [way, setWay] = useState<'calendario' | 'carpeta'>('calendario')
  // Hacia dónde se cambió, para que lo nuevo entre por ese lado.
  const [turn, setTurn] = useState(0)
  // La entrada se ve una vez, cuando ya hay algo que enseñar.
  const [arriving, setArriving] = useState(true)
  // Al volver de una carga entra por la izquierda; si no, por la derecha.
  const returned = (useLocation() as { state: { returned?: boolean } | null }).state?.returned
  const arrive = useNavigationType() !== 'POP' && returned ? 'back' : true
  const { leaving, leave } = useLeaving()
  const openImport = (id: string) => {
    askAhead(id)
    leave(() => void navigate(`/carga/${id}`))
  }
  const ready = (!!data || !!error) && (!!calendars.data || !!calendars.error)
  useEffect(() => {
    if (!ready) return
    const timer = setTimeout(() => setArriving(false), 1600)
    return () => clearTimeout(timer)
  }, [ready])
  const { sending, problem, send, cancel } = useSending()

  const sendAll = (files: PickedFile[]) =>
    send(files.length, async (onProgress, signal) => {
      let ignored = 0
      const id = await sendFolder(
        files,
        (state) => {
          ignored = state.ignored
          onProgress(state)
        },
        signal,
      )
      if (ignored) toast({ tone: 'warn', title: ignored === 1 ? 'Se ignoró 1 archivo' : `Se ignoraron ${ignored} archivos`, detail: 'No eran imágenes, videos ni un Excel.' })
      await navigate(`/carga/${id}`)
    })

  return (
    <>
      <PageHeader
        title="Carga masiva"
        tabs={
          !sending && (
            <Segmented
              label="De dónde salen las publicaciones"
              value={way}
              onChange={(next) => {
                setTurn(next === 'carpeta' ? 1 : -1)
                setWay(next)
              }}
              options={[
                { value: 'calendario', label: 'Desde un calendario', icon: CalendarDays },
                { value: 'carpeta', label: 'Desde una carpeta', icon: FolderUp },
              ]}
            />
          )
        }
      />
      {way === 'carpeta' && problem && (
        <Notice tone="danger" title={problem}>
          No se cargó nada. Corrígelo y vuelve a soltar la carpeta.
        </Notice>
      )}
      {sending ? (
        <SendingPanel sending={sending} onCancel={cancel}>
          No cierres esta pestaña. Al terminar podrás revisar todo antes de guardar.
        </SendingPanel>
      ) : (
        <div className={css.start} data-arrive={arriving ? arrive : undefined} data-leave={leaving || undefined}>
          <Slide view={way} turn={turn}>
            <div className={css.halves}>
              {way === 'calendario' ? (
                <>
                  <FromCalendar {...calendars} onOpen={openImport} />
                  <NamesGuide />
                </>
              ) : (
                <>
                  <DropZone
                    folder
                    title="Suelta aquí la carpeta del mes"
                    hint="Con el Excel y una subcarpeta por publicación. También puedes soltar solo imágenes y ponerles la fecha después."
                    accept={`${MEDIA_TYPES},.xlsx`}
                    onFiles={(files) => void sendAll(files)}
                  />
                  <FolderGuide />
                </>
              )}
            </div>
          </Slide>
        </div>
      )}
      <LoadError error={error} retry={reload} />
      {(data || !error) && (
        <div className={css.past} data-arrive={arriving ? arrive : undefined} data-leave={leaving || undefined}>
          <Table
            caption="Cargas anteriores"
            noun={['carga', 'cargas']}
            loading={!data}
            rows={data ?? []}
            getId={({ id }) => id}
            rowLabel={({ name }) => name}
            onOpen={({ id }) => openImport(id)}
            columns={[
              { id: 'name', header: 'Carga', sort: ({ name }) => name, cell: ({ name }) => name },
              {
                id: 'from',
                header: 'Desde',
                sort: ({ calendar }) => (calendar ? 'Calendario' : 'Carpeta'),
                cell: ({ calendar }) => (calendar ? 'Calendario' : 'Carpeta'),
              },
              {
                id: 'state',
                header: 'Estado',
                cell: ({ savedAt, undoneAt }) =>
                  undoneAt ? (
                    <Badge icon={RotateCcw}>Deshecha</Badge>
                  ) : savedAt ? (
                    <Badge tone="ok" icon={CircleCheck}>Guardada</Badge>
                  ) : (
                    <Badge tone="warn" icon={TriangleAlert}>Sin guardar</Badge>
                  ),
              },
              { id: 'rows', header: 'Guardadas', numeric: true, cell: ({ saved, rows }) => `${saved} de ${rows}` },
              { id: 'author', header: 'Quién', cell: ({ author }) => author },
              { id: 'at', header: 'Cuándo', sort: ({ createdAt }) => createdAt, cell: ({ createdAt }) => showMoment(createdAt) },
            ]}
            empty={
              <EmptyState icon={FileSpreadsheet} title="Todavía no hay cargas">
                Elige arriba un calendario o suelta una carpeta. Nada se guarda sin que lo revises.
              </EmptyState>
            }
          />
        </div>
      )}
    </>
  )
}
