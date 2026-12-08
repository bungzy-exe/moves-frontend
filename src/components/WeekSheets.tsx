import { carGrams, GRAMS_PER_KM } from '../data/emissions'
import { formatNumber } from '../data/legs'
import { CAR_REFERENCE_TEXT } from '../data/methods'
import BottomSheet from './BottomSheet'
import { SheetWarning } from './InfoSheetParts'
import { Link } from 'react-router'
import chevronRight from '../assets/icon-chevron-right.svg'
import './InfoSheet.css'

function kg(grams: number) {
  return `${formatNumber(grams / 1000)} kg CO₂e`
}

function EmissionsLink() {
  return (
    <Link className="info-sheet__link" to="/emissions">
      <img src={chevronRight} alt="" width={20} height={20} />
      How we calculate emissions
    </Link>
  )
}

type WeekCarSheetProps = {
  period: string
  distanceKm: number
  grams: number
  partial: boolean
  onClose: () => void
}

export function WeekCarSheet({ period, distanceKm, grams, partial, onClose }: WeekCarSheetProps) {
  const km = formatNumber(distanceKm)
  return (
    <BottomSheet title="About the car reference" open onClose={onClose}>
      <p className="info-sheet__text info-sheet__text--strong">
        Compares {period} recorded journeys with driving the same distance in a combustion engine car
        with one person in it. A reference, not a saving.
      </p>
      <p className="info-sheet__total info-sheet__total--line">
        <span>Combustion engine car · UBA Austria, data 2024</span>
        <span>{formatNumber(GRAMS_PER_KM.car)} g/km</span>
      </p>
      <p className="info-sheet__total info-sheet__total--line">
        <span>
          {partial ? 'Included journeys' : 'Recorded journeys'}, {km} km
        </span>
        <span>{kg(grams)}</span>
      </p>
      <p className="info-sheet__total">
        <span>Combustion engine car, same {km} km</span>
        <span>{kg(carGrams(distanceKm))}</span>
      </p>
      <SheetWarning>
        {`It does not assume you would have driven.${partial ? ' Transports without a distance are left out of both numbers.' : ''} Car, train and bus use the same method: direct emissions, fuel or electricity supply and making the vehicle. Walking and cycling count as 0, so the car figure includes more (building the car).${partial ? ` “Combustion engine car” is ${CAR_REFERENCE_TEXT} Percentage = (car − yours) ÷ car. A percentage appears when the car reference is 1 kg or more; within 5 % Moves says “About the same as driving”.` : ''}`}
      </SheetWarning>
      <EmissionsLink />
    </BottomSheet>
  )
}

const FACTORS = [
  { label: 'Combustion engine car, one person', value: GRAMS_PER_KM.car },
  { label: 'Train', value: GRAMS_PER_KM.train },
  { label: 'Bus', value: GRAMS_PER_KM.bus },
  { label: 'Tram (provisional)', value: GRAMS_PER_KM.tram },
  { label: 'Walk, bike', value: 0 },
]

export function WeekCalculationSheet({ onClose }: { onClose: () => void }) {
  return (
    <BottomSheet title="How we calculate emissions" open onClose={onClose}>
      <p className="info-sheet__text info-sheet__text--strong">
        Each transport: distance × emission factor. Transports add up to journeys, days and the week.
      </p>
      <div>
        {FACTORS.map((factor) => (
          <p key={factor.label} className="info-sheet__total info-sheet__total--line info-sheet__factor">
            <span>{factor.label}</span>
            <span>{formatNumber(factor.value)} g/km</span>
          </p>
        ))}
      </div>
      <SheetWarning>
        Factors: Umweltbundesamt Austria, 2024. Tram: project estimate from German and UK values, not
        an Austrian figure. Transports without a distance aren’t included. Days without entries aren’t
        included and aren’t zero.
      </SheetWarning>
      <EmissionsLink />
    </BottomSheet>
  )
}
