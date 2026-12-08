import chevronRight from '../assets/icon-chevron-right.svg'
import { modeInfo, type Mode } from '../data/modes'
import './LegCard.css'

type LegCardProps = {
  mode: Mode
  title: string
  detail: string
  extra?: string
  aside?: string
  invalid?: boolean
  onClick: () => void
}

export default function LegCard({ mode, title, detail, extra, aside, invalid, onClick }: LegCardProps) {
  const info = modeInfo(mode)

  return (
    <button
      type="button"
      className={invalid ? 'leg-card leg-card--invalid' : 'leg-card'}
      aria-invalid={invalid ? true : undefined}
      onClick={onClick}
    >
      <span className="leg-card__icon">
        <img src={info.icon} alt="" width={20} height={20} />
      </span>
      <span className="leg-card__text">
        <span className="leg-card__title">{title}</span>
        <span className="leg-card__detail">{detail}</span>
        {extra && <span className="leg-card__detail">{extra}</span>}
      </span>
      {aside && <span className="leg-card__aside">{aside}</span>}
      <img src={chevronRight} alt="" width={20} height={20} />
    </button>
  )
}
