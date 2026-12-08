import chevronDown from '../assets/icon-chevron-down.svg'
import './TimeField.css'

type TimeFieldProps = {
  id: string
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
}

const TIMES: string[] = []
for (let minutes = 0; minutes < 24 * 60; minutes += 5) {
  const hours = String(Math.floor(minutes / 60)).padStart(2, '0')
  const rest = String(minutes % 60).padStart(2, '0')
  TIMES.push(`${hours}:${rest}`)
}

export default function TimeField({ id, label, placeholder, value, onChange }: TimeFieldProps) {
  return (
    <div className="time-field">
      <label className="time-field__label" htmlFor={id}>
        {label}
      </label>
      <div className="time-field__control">
        <select
          id={id}
          className={value ? 'time-field__select' : 'time-field__select time-field__select--empty'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">{placeholder}</option>
          {TIMES.map((time) => (
            <option key={time} value={time}>
              {time}
            </option>
          ))}
        </select>
        <img className="time-field__chevron" src={chevronDown} alt="" width={20} height={20} />
      </div>
    </div>
  )
}