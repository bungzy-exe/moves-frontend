import { useState } from 'react'
import { toDateKey } from '../api/journeys'
import nextIcon from '../assets/icon-month-next.svg'
import prevIcon from '../assets/icon-month-prev.svg'
import { parseDateKey, relativeDayLabel } from '../data/days'
import BottomSheet from './BottomSheet'
import Button from './Button'
import './DateSheet.css'

type DateSheetProps = {
  open: boolean
  value: string
  onDone: (value: string) => void
  onClose: () => void
}

const WEEKDAY_HEADINGS = [
  { short: 'Mo', long: 'Monday' },
  { short: 'Tu', long: 'Tuesday' },
  { short: 'We', long: 'Wednesday' },
  { short: 'Th', long: 'Thursday' },
  { short: 'Fr', long: 'Friday' },
  { short: 'Sa', long: 'Saturday' },
  { short: 'Su', long: 'Sunday' },
]

function monthCells(year: number, month: number) {
  const first = new Date(year, month, 1)
  const leading = (first.getDay() + 6) % 7
  const count = new Date(year, month + 1, 0).getDate()
  const cells: (string | null)[] = Array.from({ length: leading }, () => null)
  for (let day = 1; day <= count; day += 1) cells.push(toDateKey(new Date(year, month, day)))
  return cells
}

export default function DateSheet({ open, value, onDone, onClose }: DateSheetProps) {
  const [todayKey] = useState(() => toDateKey(new Date()))
  const [selected, setSelected] = useState(value)
  const [shown, setShown] = useState(() => {
    const date = parseDateKey(value)
    return { year: date.getFullYear(), month: date.getMonth() }
  })

  const today = parseDateKey(todayKey)
  const atCurrentMonth = shown.year === today.getFullYear() && shown.month === today.getMonth()
  const monthTitle = new Date(shown.year, shown.month, 1).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  })
  const cells = monthCells(shown.year, shown.month)

  function moveMonth(step: number) {
    const target = new Date(shown.year, shown.month + step, 1)
    setShown({ year: target.getFullYear(), month: target.getMonth() })
  }

  return (
    <BottomSheet title="Choose a date" open={open} onClose={onClose}>
      <div className="date-sheet__month">
        <button
          type="button"
          className="date-sheet__nav"
          aria-label="Previous month"
          onClick={() => moveMonth(-1)}
        >
          <img src={prevIcon} alt="" width={9} height={12} />
        </button>
        <p className="date-sheet__title" aria-live="polite">
          {monthTitle}
        </p>
        <button
          type="button"
          className="date-sheet__nav"
          aria-label="Next month"
          disabled={atCurrentMonth}
          onClick={() => moveMonth(1)}
        >
          <img src={nextIcon} alt="" width={9} height={12} />
        </button>
      </div>

      <div className="date-sheet__grid" role="grid" aria-label={monthTitle}>
        <div className="date-sheet__row" role="row">
          {WEEKDAY_HEADINGS.map((day) => (
            <abbr key={day.short} className="date-sheet__weekday" title={day.long} role="columnheader">
              {day.short}
            </abbr>
          ))}
        </div>
        {Array.from({ length: Math.ceil(cells.length / 7) }, (_, row) => (
          <div key={row} className="date-sheet__row" role="row">
            {cells.slice(row * 7, row * 7 + 7).map((cell, index) => {
              if (!cell) return <span key={`empty-${index}`} role="gridcell" />
              const future = cell > todayKey
              const isSelected = cell === selected
              const day = parseDateKey(cell)
              return (
                <span key={cell} role="gridcell">
                  <button
                    type="button"
                    className={isSelected ? 'date-sheet__day date-sheet__day--selected' : 'date-sheet__day'}
                    aria-pressed={isSelected}
                    aria-label={day.toLocaleDateString('en-GB', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                    })}
                    disabled={future}
                    onClick={() => setSelected(cell)}
                  >
                    {day.getDate()}
                  </button>
                </span>
              )
            })}
          </div>
        ))}
      </div>

      <p className="date-sheet__selected">Selected: {relativeDayLabel(selected, todayKey)}</p>

      <Button onClick={() => onDone(selected)}>Done</Button>
    </BottomSheet>
  )
}
