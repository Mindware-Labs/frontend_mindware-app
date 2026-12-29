import { Plus, X } from 'lucide-react'
import { Button, IconButton, SelectField, TextField, TimeField } from '../../ui'
import { formats, type Format } from '../posts/post'
import css from './Calendar.module.css'
import { weekdays, type Rule } from './slots'

const ANY = 'cualquiera'
const days = weekdays.map((label, index) => ({ value: String(index + 1), label }))

/** Días y horas de publicación que se repiten cada semana. */
export function RulesEditor({ rules, onChange, error }: { rules: Rule[]; onChange: (rules: Rule[]) => void; error?: string }) {
  const edit = (index: number, part: Partial<Rule>) =>
    onChange(rules.map((rule, i) => (i === index ? { ...rule, ...part } : rule)))
  const add = () => {
    const last = rules.at(-1)
    onChange([...rules, { weekday: last ? (last.weekday % 7) + 1 : 1, at: last?.at ?? '09:00:00', format: null, topic: '' }])
  }
  return (
    <div className={css.rules}>
      {rules.map((rule, index) => (
        <div key={index} className={css.rule} role="group" aria-label={`Espacio ${index + 1}`}>
          <SelectField label="Día" value={String(rule.weekday)} options={days} onChange={(day) => edit(index, { weekday: Number(day) })} />
          <TimeField label="Hora" value={rule.at.slice(0, 5)} onChange={(time) => edit(index, { at: time && `${time}:00` })} />
          <SelectField
            label="Formato"
            value={rule.format ?? ANY}
            options={[{ value: ANY, label: 'Cualquiera' }, ...formats]}
            onChange={(format) => edit(index, { format: format === ANY ? null : (format as Format) })}
          />
          <TextField
            label="Tema"
            optional
            maxLength={120}
            value={rule.topic}
            onChange={(event) => edit(index, { topic: event.target.value })}
          />
          <IconButton icon={X} label={`Quitar el espacio ${index + 1}`} onClick={() => onChange(rules.filter((_, i) => i !== index))} />
        </div>
      ))}
      {error && (
        <p className={css.error} role="alert">
          {error}
        </p>
      )}
      <div>
        <Button icon={Plus} onClick={add}>
          Añadir un día
        </Button>
      </div>
    </div>
  )
}
