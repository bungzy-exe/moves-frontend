import { useNavigate } from 'react-router'
import chevronLeft from '../assets/icon-chevron-left.svg'
import { CAR_PEOPLE_TEXT, ELECTRIC_CAR_TEXT, GRAMS_PER_KM } from '../data/emissions'
import { formatNumber } from '../data/legs'
import { CAR_REFERENCE_TEXT, ZERO_TEXT } from '../data/methods'
import './InfoPage.css'

export default function MethodsPage() {
  const navigate = useNavigate()

  return (
    <div className="info-page">
      <header className="info-page__bar">
        <button
          type="button"
          className="info-page__back"
          aria-label="Back"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/emissions'))}
        >
          <img src={chevronLeft} alt="" width={24} height={24} />
        </button>
        <h1 className="info-page__heading">Methods and sources</h1>
      </header>

      <main className="info-page__content info-page__content--methods">
        <section className="info-page__section">
          <h2 className="info-page__title">CO₂e factors</h2>
          <p className="info-page__body">
            Per passenger-km for Austria, Umweltbundesamt (UBA), data year 2024. Car: per vehicle-km,
            shared by the people in it. Averages: your car, how full the train was and your exact route
            can differ.
          </p>
        </section>

        <section className="info-page__section">
          <h2 className="info-page__title">Tram (provisional)</h2>
          <p className="info-page__body">
            {formatNumber(GRAMS_PER_KM.tram)} g per passenger-km is a project estimate: the mean of
            about 42 g (Germany, UBA) and 36 g (UK, DESNZ 2025). No Austrian tram value was found. It
            uses neither Austrian electricity nor trams alone, and it leaves out vehicle manufacture,
            unlike the Austrian factors.
          </p>
        </section>

        <section className="info-page__section">
          <h2 className="info-page__title">Distances and zero</h2>
          <p className="info-page__body">
            A distance is either kilometres you enter yourself or an estimate you ask for. {ZERO_TEXT}{' '}
            A transport without a distance shows “not included”, never 0.
          </p>
        </section>

         <section className="info-page__section">
          <h2 className="info-page__title">Places and route estimates</h2>
          <p className="info-page__body">
            Places are found with Photon, and routes are estimated with OSRM, both from OpenStreetMap
            data © OpenStreetMap contributors (ODbL). Nothing is sent until you tap Search or
            Estimate distance. Then only the search text or two approximate points (rounded to about
            100 m) are sent; the services are public and run by others. An estimate is the road or
            path length between those points, so it can differ from your real route. It is available
            for walking, cycling and car; for bus, train and tram you enter the distance yourself.
            An estimated distance is marked “Distance estimated” on the journey.
          </p>
        </section>

        <section className="info-page__section">
          <h2 className="info-page__title">Car comparison</h2>
          <p className="info-page__body">
            Today and journey details compare your recorded journeys with driving the same distance
            in a combustion engine car: {formatNumber(GRAMS_PER_KM.car)} g CO₂e per km, one person
            (UBA: {CAR_REFERENCE_TEXT.replace(/\.$/, '')}). A reference, not a saving. Percentage = (car − yours) ÷ car.
            A percentage appears when the car reference is 1 kg or more; within 5 % Moves says
            “About the same as driving”.
          </p>
          <p className="info-page__body">{ELECTRIC_CAR_TEXT}</p>
          <p className="info-page__body">{CAR_PEOPLE_TEXT}</p>
        </section>
      </main>
    </div>
  )
}
