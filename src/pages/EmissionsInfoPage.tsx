import { Link, useNavigate } from 'react-router'
import chevronLeft from '../assets/icon-chevron-left.svg'
import chevronRight from '../assets/icon-chevron-right.svg'
import TabBar from '../components/TabBar'
import { ELECTRIC_CAR_GRAMS_PER_KM, GRAMS_PER_KM } from '../data/emissions'
import { formatNumber } from '../data/legs'
import { ZERO_TEXT } from '../data/methods'
import './InfoPage.css'

const FACTORS = [
  { label: 'Combustion engine car, one person', value: GRAMS_PER_KM.car },
  { label: 'Electric car, one person', value: ELECTRIC_CAR_GRAMS_PER_KM },
  { label: 'Car lift', value: '÷ people in the car' },
  { label: 'Train', value: GRAMS_PER_KM.train },
  { label: 'Bus', value: GRAMS_PER_KM.bus },
  { label: 'Tram (provisional)', value: GRAMS_PER_KM.tram },
  { label: 'Walk, bike', value: 0 },
]

export default function EmissionsInfoPage() {
  const navigate = useNavigate()

  return (
    <div className="info-page info-page--tabs">
      <header className="info-page__bar">
        <button
          type="button"
          className="info-page__back"
          aria-label="Back"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/me'))}
        >
          <img src={chevronLeft} alt="" width={24} height={24} />
        </button>
        <h1 className="info-page__heading">How we calculate emissions</h1>
      </header>

      <main className="info-page__content info-page__content--emissions">
        <p className="info-page__lead">
          CO₂e (carbon dioxide equivalent) puts all greenhouse gases from travel into one number: the
          amount of CO₂ with the same warming effect. Every number in Moves is an estimate: distance
          × emission factor, added up per transport, journey, day and week.
        </p>

        <section className="info-page__section" aria-labelledby="factors-label">
          <div>
            <h2 className="info-page__label" id="factors-label">
              Emission factors · grams per km
            </h2>
            <p className="info-page__source">
              Umweltbundesamt Austria, Emissionskennzahlen, data 2024 (updated May 2026).
            </p>
          </div>
          <dl className="info-page__table">
            {FACTORS.map((factor) => (
              <div key={factor.label}>
                <dt>{factor.label}</dt>
                <dd>{typeof factor.value === 'number' ? formatNumber(factor.value) : factor.value}</dd>
              </div>
            ))}
          </dl>
          <p className="info-page__small">
            Car: per vehicle-km, shared by the people in the car. Electric car: Austrian electricity
            mix incl. imports, plus making the car. Train and bus: per passenger-km. The tram value is a
            project estimate from German and UK figures, not an Austrian value. {ZERO_TEXT}
          </p>
        </section>

        <section className="info-page__section" aria-labelledby="counted-label">
          <h2 className="info-page__label" id="counted-label">
            What is counted
          </h2>
          <h3 className="info-page__subtitle">Exhaust, energy supply and the vehicle</h3>
          <p className="info-page__body info-page__body--muted">
            For car, train and bus the factors include direct exhaust, producing the fuel or
            electricity, and building the vehicles. The tram estimate leaves out building the
            vehicles.
          </p>
          <h3 className="info-page__subtitle">Only what you record</h3>
          <p className="info-page__body info-page__body--muted">
            Moves counts the journeys you record. A day you haven’t answered stays “not recorded”,
            never 0, and a transport without a distance shows “not included”.
          </p>
        </section>

        <Link className="info-page__link" to="/methods">
          <img src={chevronRight} alt="" width={6} height={11} />
          Methods and sources
        </Link>
      </main>

      <TabBar />
    </div>
  )
}
