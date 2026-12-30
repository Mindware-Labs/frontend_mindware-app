import { Megaphone, Plus } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Badge, ButtonLink, EmptyState, Progress, Table, Tags } from '../../ui'
import { api } from '../api'
import { showDay } from '../dates'
import { useLoad } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { useFilters } from '../useFilters'
import { progressOf, states, type Campaign } from './campaign'
import css from './Campaigns.module.css'

const ALL = 'todas'

export function Campaigns() {
  const navigate = useNavigate()
  const { data, error, reload } = useLoad(() => api<Campaign[]>('GET', '/campaigns'))
  const { values, update } = useFilters(['estado'] as const)
  const chosen = values.estado in states ? (values.estado as Campaign['state']) : ALL
  const count = (state: Campaign['state']) => data?.filter((campaign) => campaign.state === state).length ?? 0
  const create = (
    <ButtonLink to="/campanas/nueva" variant="primary" icon={Plus}>
      Crear campaña
    </ButtonLink>
  )

  return (
    <>
      <PageHeader
        title="Campañas"
        summary={
          data && (
            <Tags
              label="Estado de las campañas"
              value={chosen}
              onChange={(estado) => update({ estado: estado === ALL ? '' : estado })}
              options={[
                { value: ALL, label: 'Todas', count: data.length },
                { value: 'activa', label: 'Activas', count: count('activa') },
                { value: 'por_empezar', label: 'Por empezar', count: count('por_empezar') },
                { value: 'en_pausa', label: 'En pausa', count: count('en_pausa') },
                { value: 'cerrada', label: 'Cerradas', count: count('cerrada') },
              ]}
            />
          )
        }
        action={create}
      />
      <LoadError error={error} retry={reload} />
      {(data || !error) && (
        <Table
          caption="Campañas"
          noun={['campaña', 'campañas']}
          pageKey={chosen}
          loading={!data}
          rows={data?.filter(({ state }) => chosen === ALL || state === chosen) ?? []}
          getId={({ id }) => id}
          rowLabel={({ name }) => name}
          onOpen={({ id }) => void navigate(`/campanas/${id}`)}
          columns={[
            { id: 'name', header: 'Campaña', sort: ({ name }) => name, cell: ({ name }) => name },
            {
              id: 'state',
              header: 'Estado',
              cell: ({ state }) => (
                <Badge tone={states[state].tone} icon={states[state].icon}>
                  {states[state].label}
                </Badge>
              ),
            },
            {
              id: 'dates',
              header: 'Fechas',
              sort: ({ startsOn }) => startsOn,
              cell: ({ startsOn, endsOn }) => `${showDay(startsOn)} al ${showDay(endsOn)}`,
            },
            {
              id: 'progress',
              header: 'Avance',
              cell: (campaign) => (
                <div className={css.progress}>
                  <Progress label={campaign.name} parts={progressOf(campaign)} total={campaign.target ?? undefined} legend={false} />
                  <span>
                    {campaign.published} de {campaign.target ?? campaign.total} publicadas
                  </span>
                </div>
              ),
            },
            { id: 'owner', header: 'Responsable', sort: ({ owner }) => owner ?? '', cell: ({ owner }) => owner ?? 'Nadie' },
          ]}
          empty={
            chosen === ALL ? (
              <EmptyState icon={Megaphone} title="Todavía no hay campañas" action={<ButtonLink to="/campanas/nueva" icon={Plus}>Crear campaña</ButtonLink>}>
                Agrupa las publicaciones de un lanzamiento o una promoción y sigue su avance.
              </EmptyState>
            ) : (
              <EmptyState icon={Megaphone} title="No hay campañas en este estado">
                Mira las demás en «Todas».
              </EmptyState>
            )
          }
        />
      )}
    </>
  )
}
