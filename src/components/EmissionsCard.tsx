import infoIcon from '../assets/icon-info.svg'
import './EmissionsCard.css'

type EmissionsCardProps = {
  percentLower: number
}

export default function EmissionsCard({ percentLower }: EmissionsCardProps) {
  return (
    <section className="emissions-card" aria-label="Comparison with driving">
      <div>
        <p className="emissions-card__title">About {percentLower}% lower emissions</p>
        <p className="emissions-card__body">
          Compared with driving the same distance in a combustion engine car.
        </p>
      </div>
      <span
        className="emissions-card__icon"
        aria-hidden="true"
        style={{ maskImage: `url("${infoIcon}")`, WebkitMaskImage: `url("${infoIcon}")` }}
      />
    </section>
  )
}
