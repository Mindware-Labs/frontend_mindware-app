import { SelectField, type SelectOption } from '../../ui'
import { formats, useCampaigns, usePeople, type Format } from './post'

const ALL = 'todos'

/** Un filtro. Sin elegir nada, no filtra. */
export function FilterSelect({
  label,
  all,
  options,
  value,
  onChange,
}: {
  label: string
  /** «Todos», «Todas»… */
  all: string
  options: SelectOption<string>[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <SelectField
      label={label}
      value={value || ALL}
      options={[{ value: ALL, label: all }, ...options]}
      onChange={(next) => onChange(next === ALL ? '' : next)}
    />
  )
}

type Props = { value: string; onChange: (value: string) => void }

export const FormatFilter = (props: Props) => (
  <FilterSelect label="Formato" all="Todos" options={formats as SelectOption<Format>[]} {...props} />
)

export function CampaignFilter(props: Props) {
  const campaigns = useCampaigns()
  return (
    <FilterSelect label="Campaña" all="Todas" options={campaigns.map(({ id, name }) => ({ value: id, label: name }))} {...props} />
  )
}

export function PersonFilter({ label = 'Creada por', ...props }: Props & { label?: string }) {
  const people = usePeople()
  return <FilterSelect label={label} all="Todos" options={people.map(({ id, name }) => ({ value: id, label: name }))} {...props} />
}
