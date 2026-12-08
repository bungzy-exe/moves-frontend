import chevronRight from '../assets/icon-chevron-right.svg'
import { modeInfo, type Mode } from '../data/modes'
import './LegCard.css'

type LegCardProps = {
  mode: Mode
  title: string
  detail: string
  onClick: () => void
}

export default function LegCard({ mode, title, detail, onClick }: LegCardProps) {
  const info = modeInfo(mode)

  return (
    <button type="button" className="leg-card" onClick={onClick}>
      <span className="leg-card__icon">
        <img src={info.icon} alt="" width={20} height={20} />
      </span>
      <span className="leg-card__text">
        <span className="leg-card__title">{title}</span>
        <span className="leg-card__detail">{detail}</span>
      </span>
      <img src={chevronRight} alt="" width={20} height={20} />
    </button>
  )
}