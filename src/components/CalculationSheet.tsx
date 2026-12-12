import { CAR_PEOPLE_TEXT, ELECTRIC_CAR_TEXT, formatKg, GRAMS_PER_KM, journeyGrams, legFactor, legGrams, legPeople, PROVISIONAL_MODES, type CarType } from '../data/emissions'
import { formatNumber } from '../data/legs'
import { CAR_REFERENCE_TEXT } from '../data/methods'
import { modeInfo, type Mode } from '../data/modes'
import BottomSheet from './BottomSheet'
import { MethodsLink, SheetWarning } from './InfoSheetParts'
import './InfoSheet.css'

type SheetLeg = { _id?: string; mode: Mode; distanceKm: number | null; carType?: CarType | null;people?: number | null }

type CalculationSheetProps = {
  legs: SheetLeg[]
  onClose: () => void
}

function legSub(leg: SheetLeg) {
  if (GRAMS_PER_KM[leg.mode] === 0) return 'Counts as 0'
  if (leg.distanceKm === null) return 'No distance, so not included'
  const provisional = PROVISIONAL_MODES.includes(leg.mode) ? ', provisional' : ''
  const share = legPeople(leg) > 1 ? ` ÷ ${legPeople(leg)} people` : ''
  return `${formatNumber(legFactor(leg))} g per km${share}${provisional}`
}

function journeyTotal(legs: SheetLeg[]) {
  const all = journeyGrams(legs)
  if (all !== null) return `about ${formatKg(all)} CO₂e`
  const known = legs.map(legGrams).filter((grams): grams is number => grams !== null)
  if (known.length === 0) return 'not included'
  return `at least ${formatKg(known.reduce((sum, grams) => sum + grams, 0))} CO₂e`
}

export default function CalculationSheet({ legs, onClose }: CalculationSheetProps) {
  const hasCar = legs.some((leg) => leg.mode === 'car')
  const hasTram = legs.some((leg) => PROVISIONAL_MODES.includes(leg.mode) && leg.distanceKm !== null)
  const missing = legs.some((leg) => legGrams(leg) === null)

  return (
    <BottomSheet title="How we calculate emissions" open onClose={onClose}>
      <p className="info-sheet__text">Distance × a factor per km, for each transport.</p>
      {hasCar && (
        <p className="info-sheet__text">
          Car: the distance × {formatNumber(GRAMS_PER_KM.car)} g CO₂e per km (UBA Austria 2024: {CAR_REFERENCE_TEXT.replace(/\.$/, '')}).
        </p>
      )}

      {hasCar && <p className="info-sheet__text">{ELECTRIC_CAR_TEXT}</p>}
      {hasCar && <p className="info-sheet__text">{CAR_PEOPLE_TEXT}</p>}

      <ul className="info-sheet__rows">
        {legs.map((leg, index) => {
          const info = modeInfo(leg.mode)
          const grams = legGrams(leg)
          return (
            <li key={leg._id ?? index} className="info-sheet__row">
              <img src={info.icon} alt="" width={22} height={22} />
              <div>
                <p className="info-sheet__row-title">
                  {info.label} ·{' '}
                  {leg.distanceKm === null ? 'distance unknown' : `${formatNumber(leg.distanceKm)} km`}
                </p>
                <p className="info-sheet__row-sub">{legSub(leg)}</p>
              </div>
              <span className="info-sheet__value">{grams === null ? '–' : grams >= 1000 ? formatKg(grams) : `${Math.round(grams)} g`}</span>
            </li>
          )
        })}
      </ul>

      <p className="info-sheet__total">
        <span>This journey</span>
        <span>{journeyTotal(legs)}</span>
      </p>

      {hasTram && (
        <SheetWarning>Provisional: tram uses a project estimate, not an official Austrian value.</SheetWarning>
      )}
      {missing && (
        <SheetWarning>A transport without a distance shows “not included”, never 0.</SheetWarning>
      )}
      {!hasTram && !missing && (
        <SheetWarning>
          {hasCar && !legs.some((leg) => leg.mode === 'car' && leg.carType === 'electric')
            ? 'Combustion engine car assumed. Estimates, not exact values.'
            : 'Estimates, not exact values.'}
        </SheetWarning>
      )}

      <MethodsLink />
    </BottomSheet>
  )
}
