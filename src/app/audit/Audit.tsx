import { Blocks, Download, History, ScrollText, SearchX, Server, Users, Zap } from 'lucide-react'
import { useState } from 'react'
import { Button, ButtonLink, DateField, EmptyState, Filters, Panel, Segmented, SearchField, Skeleton } from '../../ui'
import { api } from '../api'
import { Diary, type Entry } from '../Diary'
import { useLoadBy } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { withQuery } from '../posts/post'
import { CampaignFilter, FilterSelect, PersonFilter } from '../posts/PostFilters'
import { useAction } from '../useAction'
import { useFilters } from '../useFilters'
import css from './Audit.module.css'

type Page = { records: Entry[]; more: boolean; actions: { value: string; label: string }[] }

const modules = [
  { value: 'publicaciones', label: 'Publicaciones' },
  { value: 'calendario', label: 'Calendario' },
  { value: 'campanas', label: 'Campañas' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'equipo', label: 'Equipo' },
  { value: 'sistema', label: 'Sistema' },
]

export function Audit() {
  const { running, run } = useAction()
  const { values, update } = useFilters(['quien', 'texto', 'persona', 'modulo', 'accion', 'campana', 'desde', 'hasta'] as const)
  const system = values.quien === 'sistema'
  const query = {
    search: values.texto,
    person: system ? '' : values.persona,
    module: values.modulo,
    action: values.accion,
    campaign: values.campana,
    from: values.desde,
    to: values.hasta,
    system,
  }
  const path = withQuery('/audit', query)
  const { data, error, reload } = useLoadBy(path, () => api<Page>('GET', path))
  const [older, setOlder] = useState<{ path: string; records: Entry[]; more: boolean }>()
  const extra = older?.path === path ? older : undefined
  const records = [...(data?.records ?? []), ...(extra?.records ?? [])]

  const count = [query.person, values.modulo, values.accion, values.campana, values.desde, values.hasta].filter(Boolean).length
  const active = count > 0 || !!values.texto
  const clear = active
    ? () => update({ texto: '', persona: '', modulo: '', accion: '', campana: '', desde: '', hasta: '' })
    : undefined

  const loadMore = () =>
    run('more', async () => {
      const page = await api<Page>('GET', withQuery('/audit', { ...query, before: String(records.at(-1)!.id) }))
      setOlder({ path, records: [...(extra?.records ?? []), ...page.records], more: page.more })
    })

  return (
    <>
      <PageHeader
        title="Auditoría"
        tabs={
          <Segmented
            label="Quién lo hizo"
            value={system ? 'sistema' : 'equipo'}
            onChange={(quien) => update({ quien: quien === 'equipo' ? '' : quien, accion: '' })}
            options={[
              { value: 'equipo', label: 'Equipo', icon: Users },
              { value: 'sistema', label: 'Sistema', icon: Server },
            ]}
          />
        }
        action={
          <ButtonLink to={`/api${withQuery('/audit/export', query)}`} external icon={Download}>
            {active ? 'Exportar lo filtrado' : 'Exportar a Excel'}
          </ButtonLink>
        }
      />
      <Filters
        count={count}
        onClear={clear}
        search={<SearchField label="Buscar por nombre" value={values.texto} onChange={(texto) => update({ texto })} />}
      >
        {!system && <PersonFilter label="Persona" value={values.persona} onChange={(persona) => update({ persona })} />}
        <FilterSelect label="Módulo" all="Todos" icon={Blocks} options={modules} value={values.modulo} onChange={(modulo) => update({ modulo })} />
        <FilterSelect label="Acción" all="Todas" icon={Zap} options={data?.actions ?? []} value={values.accion} onChange={(accion) => update({ accion })} />
        <CampaignFilter value={values.campana} onChange={(campana) => update({ campana })} />
        <DateField compact label="Desde" value={values.desde} max={values.hasta || undefined} onChange={(desde) => update({ desde })} />
        <DateField compact label="Hasta" value={values.hasta} min={values.desde || undefined} onChange={(hasta) => update({ hasta })} />
      </Filters>
      <LoadError error={error} retry={reload} />
      {!data && !error && <Skeleton height="16rem" />}
      {data && !records.length && (
        <EmptyState
          card
          icon={active ? SearchX : ScrollText}
          title={active ? 'Nada coincide' : 'Todavía no hay registros'}
          action={clear && <Button onClick={clear}>Limpiar filtros</Button>}
        >
          {active
            ? 'Prueba con otras fechas o quita algún filtro.'
            : system
              ? 'Aquí verás lo que la app hace sola, como publicar o reintentar.'
              : 'Aquí quedará todo lo que haga el equipo.'}
        </EmptyState>
      )}
      {records.length > 0 && (
        <Panel icon={History} title="Primero lo más reciente">
          <Diary entries={records} />
        </Panel>
      )}
      {(extra ?? data)?.more && (
        <div className={css.center}>
          <Button loading={running === 'more'} onClick={() => void loadMore()}>
            Ver más antiguos
          </Button>
        </div>
      )}
    </>
  )
}
