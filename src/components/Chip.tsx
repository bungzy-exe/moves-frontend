import './Chip.css'

type ChipProps = {
  label: string
  accessibleLabel?: string
  icon?: string
  selected: boolean
  onClick: () => void
}

export default function Chip({ label, accessibleLabel, icon, selected, onClick }: ChipProps) {
  return (
    <button
      type="button"
      className={selected ? 'chip chip--selected' : 'chip'}
      aria-pressed={selected}
      aria-label={accessibleLabel}
      onClick={onClick}
    >
      {icon && <img src={icon} alt="" width={16} height={16} />}
      {label}
    </button>
  )
}