import { modeInfo, type Mode } from '../data/modes'
import './LegCard.css'

type LegCardProps = {
  mode: Mode
  title: string
  detail: string
}

export default function LegCard({ mode, title, detail }: LegCardProps) {
  const info = modeInfo(mode)

  return (
    <div className="leg-card">
      <span className="leg-card__icon">
        <img src={info.icon} alt="" width={20} height={20} />
      </span>
      <span className="leg-card__text">
        <span className="leg-card__title">{title}</span>
        <span className="leg-card__detail">{detail}</span>
      </span>
    </div>
  )
}