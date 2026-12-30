import css from './Tags.module.css'

/** Resumen de un listado en la cabecera: cada estado con su cantidad. Al pulsar uno, filtra. */
export function Tags<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { value: T; label: string; count?: number }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className={css.tags}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          className={css.tag}
          onClick={() => onChange(option.value)}
        >
          {option.count !== undefined && <strong>{option.count}</strong>}
          {option.label}
        </button>
      ))}
    </div>
  )
}
