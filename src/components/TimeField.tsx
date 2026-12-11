import './TimeField.css'

type TimeFieldProps = {
  id: string
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
}

export default function TimeField({ id, label, value, onChange }: TimeFieldProps) {
  return (
    <div className="time-field">
      <label className="time-field__label" htmlFor={id}>
        {label}
      </label>
            <div className="time-field__control">
        <input
          id={id}
          type="time"
          step={300}
          className={value ? 'time-field__select' : 'time-field__select time-field__select--empty'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </div>
  )
}