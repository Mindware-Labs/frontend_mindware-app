import { Folder, Image, UserRound, type LucideIcon } from 'lucide-react'
import { SelectField, type SelectOption } from '../../ui'
import { formats, useCampaigns, usePeople, type Format } from './post'

/** Un filtro. Sin elegir nada, no filtra. */
export function FilterSelect({
  label,
  all,
  icon,
  options,
  value,
  onChange,
}: {
  label: string
  /** «Todos», «Todas»… */
  all: string
  icon?: LucideIcon
  options: SelectOption<string>[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <SelectField
      compact
      icon={icon}
      label={label}
      value={value}
      options={[{ value: '', label: all }, ...options]}
      onChange={onChange}
    />
  )
}

type Props = { value: string; onChange: (value: string) => void }

export const FormatFilter = (props: Props) => (
  <FilterSelect label="Formato" all="Todos" icon={Image} options={formats as SelectOption<Format>[]} {...props} />
)

export function CampaignFilter(props: Props) {
  const campaigns = useCampaigns()
  return (
    <FilterSelect label="Campaña" all="Todas" icon={Folder} options={campaigns.map(({ id, name }) => ({ value: id, label: name }))} {...props} />
  )
}

export function PersonFilter({ label = 'Creada por', ...props }: Props & { label?: string }) {
  const people = usePeople()
  return <FilterSelect label={label} all="Todos" icon={UserRound} options={people.map(({ id, name }) => ({ value: id, label: name }))} {...props} />
}
