export const CAR_REFERENCE_TEXT =
  'the average Austrian passenger car, with internal combustion engine (ICE) petrol and diesel cars for about 95 % of car kilometres, battery-electric for 5 %. UBA has no factor for combustion engine cars only, so Moves uses this fleet average as an approximate stand-in.'

export const ZERO_TEXT =
  'Walking and cycling count as 0: no exhaust during the journey; making a bike or shoes isn’t included.'

export const SAME_AS_DRIVING_PERCENT = 5
export const MIN_CAR_REFERENCE_GRAMS = 1000

export function comparisonTitle(percentLower: number) {
  if (Math.abs(percentLower) <= SAME_AS_DRIVING_PERCENT) return 'About the same as driving'
  if (percentLower > 0) return `About ${percentLower}% lower emissions`
  return `About ${Math.abs(percentLower)}% higher emissions`
}
