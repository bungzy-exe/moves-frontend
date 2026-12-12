import { Link } from 'react-router'
import infoIcon from '../assets/icon-info.svg'
import { EMISSION_SOURCE, formatKg } from '../data/emissions'
import './EstimateBox.css'
import chevronRight from '../assets/icon-chevron-right.svg'

type EstimateBoxProps = {
  grams: number | null | undefined
  note?: string
}

export default function EstimateBox({ grams, note }: EstimateBoxProps) {
  return (
    <section className="estimate-box" aria-label="CO₂e estimate">
      {grams !== undefined && grams !== null && (
        <p className="estimate-box__total">Estimated: {formatKg(grams)} CO₂e</p>
      )}
      {note && <p className="estimate-box__note">{note}</p>}
      <Link className="estimate-box__source" to="/emissions">
        <span
          className="estimate-box__icon"
          aria-hidden="true"
          style={{ maskImage: `url("${infoIcon}")`, WebkitMaskImage: `url("${infoIcon}")` }}
        />
        {EMISSION_SOURCE} · How we calculate emissions
        <img className="estimate-box__chevron" src={chevronRight} alt="" width={6} height={11} />
      </Link>
    </section>
  )
}
