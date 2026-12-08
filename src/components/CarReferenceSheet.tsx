import { carGrams, formatKg, GRAMS_PER_KM } from '../data/emissions'
import { formatNumber } from '../data/legs'
import { CAR_REFERENCE_TEXT, comparisonTitle } from '../data/methods'
import BottomSheet from './BottomSheet'
import { MethodsLink, SheetWarning } from './InfoSheetParts'
import './InfoSheet.css'

type CarReferenceSheetProps = {
  distanceKm: number
  grams: number
  partial: boolean
  onClose: () => void
}

function kgNumber(grams: number) {
  return formatKg(grams).replace(' kg', '')
}

export default function CarReferenceSheet({ distanceKm, grams, partial, onClose }: CarReferenceSheetProps) {
  const car = carGrams(distanceKm)
  const percent = Math.round((1 - grams / car) * 100)
  const km = formatNumber(distanceKm)
  const title = comparisonTitle(percent)
  const result = title.startsWith('About the same') ? 'about the same as driving' : `${Math.abs(percent)} % ${percent > 0 ? 'lower' : 'higher'}`

  return (
    <BottomSheet title="About the car reference" open onClose={onClose}>
      <p className="info-sheet__text info-sheet__text--strong">
        Compares today’s {partial ? 'included ' : ''}recorded journeys with driving the same distance
        in a combustion engine car with one person in it. A reference, not a saving: it does not
        assume you would have driven.
      </p>
      <p className="info-sheet__text info-sheet__text--strong">
        Combustion engine car: {formatNumber(GRAMS_PER_KM.car)} g CO₂e per km (Umweltbundesamt
        Austria, data 2024), {CAR_REFERENCE_TEXT} Includes fuel supply and building the car.
      </p>

      <p className="info-sheet__total info-sheet__total--line">
        <span>
          {partial ? 'Included journeys' : 'Recorded journeys'}, {km} km
        </span>
        <span>{formatKg(grams)} CO₂e</span>
      </p>
      <p className="info-sheet__total">
        <span>Combustion engine car, same {km} km</span>
        <span>{formatKg(car)} CO₂e</span>
      </p>

      <SheetWarning>
        {`(${kgNumber(car)} – ${kgNumber(grams)}) ÷ ${kgNumber(car)} ≈ ${result}. A percentage appears when the car reference is 1 kg or more; within 5 % Moves says “About the same as driving”. Estimates, not measurements.`}
      </SheetWarning>

      <MethodsLink />
    </BottomSheet>
  )
}
