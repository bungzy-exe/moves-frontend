import chevronDown from '../assets/icon-chevron-down.svg'
import { toDateKey } from '../api/journeys'
import './TimeField.css'

type DateFieldProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  days?: number
}

function dayOptions(count: number) {
  const today = new Date()
  const options: { value: string; label: string }[] = []
  for (let back = 0; back < count; back += 1) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back)
    const short = day.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
    let label = short
    if (back === 0) label = `Today · ${short}`
    if (back === 1) label = `Yesterday · ${short}`
    options.push({ value: toDateKey(day), label })
  }
  return options
}

export default function DateField({ id, label, value, onChange, days = 7 }: DateFieldProps) {
  const options = dayOptions(days)
  if (value && !options.some((option) => option.value === value)) {
    const [year, month, day] = value.split('-').map(Number)
    const label = new Date(year, month - 1, day).toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    })
    options.push({ value, label })
  }

  return (
    <div className="time-field">
      <label className="time-field__label" htmlFor={id}>
        {label}
      </label>
      <div className="time-field__control">
        <select
          id={id}
          className="time-field__select"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <img className="time-field__chevron" src={chevronDown} alt="" width={20} height={20} />
      </div>
    </div>
  )
}
