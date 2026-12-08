import { useState } from 'react'
import { toDateKey } from '../api/journeys'
import chevronDown from '../assets/icon-chevron-down.svg'
import { relativeDayLabel } from '../data/days'
import DateSheet from './DateSheet'
import './TimeField.css'

type DateFieldProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
}

export default function DateField({ id, label, value, onChange }: DateFieldProps) {
  const [open, setOpen] = useState(false)
  const [todayKey] = useState(() => toDateKey(new Date()))

  return (
    <div className="time-field">
      <span className="time-field__label" id={`${id}-label`}>
        {label}
      </span>
      <div className="time-field__control">
        <button
          type="button"
          id={id}
          className="time-field__select time-field__button"
          aria-labelledby={`${id}-label ${id}`}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          {relativeDayLabel(value, todayKey)}
        </button>
        <img className="time-field__chevron" src={chevronDown} alt="" width={20} height={20} />
      </div>
      {open && (
        <DateSheet
          open
          value={value}
          onClose={() => setOpen(false)}
          onDone={(picked) => {
            setOpen(false)
            if (picked !== value) onChange(picked)
          }}
        />
      )}
    </div>
  )
}
