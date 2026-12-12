import infoIcon from '../assets/icon-info.svg'
import peek from '../assets/splash/peek.png'
import { comparisonTitle } from '../data/methods'
import './EmissionsCard.css'

type EmissionsCardProps = {
  percentLower: number
  partial?: boolean
  onInfo?: () => void
}

export default function EmissionsCard({ percentLower, partial = false, onInfo }: EmissionsCardProps) {
  return (
    <section className="emissions-card" aria-label="Comparison with driving">
      <img className="emissions-card__peek" src={peek} alt="" />
      <div className="emissions-card__text">
        <p className="emissions-card__title">{comparisonTitle(percentLower)}</p>
        <p className="emissions-card__body">
          {partial ? 'Included journeys, compared' : 'Compared'} with driving the same distance in a
          combustion engine car.
        </p>
      </div>
      <button type="button" className="emissions-card__info" aria-label="About the car reference" onClick={onInfo}>
        <span
          className="emissions-card__icon"
          aria-hidden="true"
          style={{ maskImage: `url("${infoIcon}")`, WebkitMaskImage: `url("${infoIcon}")` }}
        />
      </button>
    </section>
  )
}