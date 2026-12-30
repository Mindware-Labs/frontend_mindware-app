import { CircleCheck, Download, FileSpreadsheet, RotateCcw, TriangleAlert, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Badge, Button, ButtonLink, DropZone, EmptyState, Notice, Panel, Progress, Table, useToast, type PickedFile } from '../../ui'
import { api, ApiError } from '../api'
import { showMoment } from '../dates'
import { useLoad } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { MEDIA_TYPES } from '../posts/upload'
import css from './Imports.module.css'
import { sendFolder, type Sending } from './send'
import type { Import } from './types'

export function Imports() {
  const navigate = useNavigate()
  const toast = useToast()
  const { data, error, reload } = useLoad(() => api<Import[]>('GET', '/imports'))
  const [sending, setSending] = useState<Sending>()
  const [problem, setProblem] = useState<string>()
  const cancel = useRef<AbortController>(null)

  useEffect(() => {
    if (!sending) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [sending])
  useEffect(() => () => cancel.current?.abort(), [])

  const send = async (files: PickedFile[]) => {
    const control = new AbortController()
    cancel.current = control
    setProblem(undefined)
    setSending({ done: 0, total: files.length, ignored: 0 })
    let ignored = 0
    try {
      const id = await sendFolder(
        files,
        (state) => {
          ignored = state.ignored
          setSending(state)
        },
        control.signal,
      )
      if (ignored) toast({ tone: 'warn', title: ignored === 1 ? 'Se ignoró 1 archivo' : `Se ignoraron ${ignored} archivos`, detail: 'No eran imágenes, videos ni un Excel.' })
      await navigate(`/carga/${id}`)
    } catch (failure) {
      if (!(failure instanceof ApiError)) throw failure
      setProblem(failure.message)
    } finally {
      setSending(undefined)
    }
  }

  return (
    <>
      <PageHeader
        title="Carga masiva"
        action={
          <ButtonLink to="/plantilla-calendario.xlsx" external icon={Download}>
            Descargar plantilla de Excel
          </ButtonLink>
        }
      />
      {problem && (
        <Notice tone="danger" title={problem}>
          No se cargó nada. Corrígelo y vuelve a soltar la carpeta.
        </Notice>
      )}
      {sending ? (
        <Panel
          icon={Upload}
          title={sending.total ? `Subiendo ${Math.min(sending.done + 1, sending.total)} de ${sending.total}` : 'Leyendo el Excel'}
          action={
            <Button size="sm" onClick={() => cancel.current?.abort()}>
              Cancelar
            </Button>
          }
        >
          <div className={css.form}>
            <Progress label="Archivos subidos" total={sending.total} legend={false} parts={[{ label: 'Subidos', value: sending.done, tone: 'accent' }]} />
            <p className={css.muted}>No cierres esta pestaña. Al terminar podrás revisar todo antes de guardar.</p>
          </div>
        </Panel>
      ) : (
        <DropZone
          folder
          title="Suelta aquí la carpeta del mes"
          hint="Con el Excel y una subcarpeta por publicación. También puedes soltar solo imágenes: se reparten en los días libres del plan."
          accept={`${MEDIA_TYPES},.xlsx`}
          onFiles={(files) => void send(files)}
        />
      )}
      <LoadError error={error} retry={reload} />
      {(data || !error) && (
        <Table
          caption="Cargas anteriores"
          noun={['carga', 'cargas']}
          loading={!data}
          rows={data ?? []}
          getId={({ id }) => id}
          rowLabel={({ name }) => name}
          onOpen={({ id }) => void navigate(`/carga/${id}`)}
          columns={[
            { id: 'name', header: 'Carga', sort: ({ name }) => name, cell: ({ name }) => name },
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
              Descarga la plantilla, llénala y suelta la carpeta arriba. Nada se guarda sin que lo revises.
            </EmptyState>
          }
        />
      )}
    </>
  )
}
