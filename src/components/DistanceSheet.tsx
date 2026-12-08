import { useState } from 'react'
import BottomSheet from './BottomSheet'
import Button from './Button'
import TextField from './TextField'
import './DistanceSheet.css'

type DistanceSheetProps = {
  modeLabel: string
  context: string
  saving: boolean
  failed: boolean
  onSave: (distanceKm: number) => void
  onClose: () => void
}

export default function DistanceSheet({ modeLabel, context, saving, failed, onSave, onClose }: DistanceSheetProps) {
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | undefined>()

  function handleSave() {
    const clean = value.trim().replace(',', '.')
    const number = Number(clean)
    if (!clean || !Number.isFinite(number) || number <= 0 || number > 2000) {
      setError('Enter a distance in km, like 5 or 12.5.')
      return
    }
    onSave(number)
  }

  return (
    <BottomSheet title={`Distance · ${modeLabel} transport`} open onClose={onClose}>
      <p className="distance-sheet__context">{context}</p>
      <p className="distance-sheet__text">
        Type the kilometres for this transport. Leave it empty and the transport stays “not included”.
      </p>
      <div className="distance-sheet__field">
        <span className="distance-sheet__need">Needed to count this transport</span>
        <TextField
          id="add-distance"
          label="Distance (km)"
          inputMode="decimal"
          suffix="km"
          helper="Kilometres, for example 5 or 12.5."
          error={error ?? (failed ? 'Couldn’t save. Check your connection and try again.' : undefined)}
          value={value}
          onChange={(next) => {
            setValue(next)
            setError(undefined)
          }}
        />
      </div>
      <div className="distance-sheet__actions">
        <Button disabled={saving} onClick={handleSave}>
          {saving ? 'Saving…' : 'Save distance'}
        </Button>
        <button type="button" className="distance-sheet__cancel" onClick={onClose}>
          Cancel
        </button>
      </div>
    </BottomSheet>
  )
}
