export const REASONS = [
  'Carrying things',
  'Short on time',
  'No other way',
  'Weather',
  'Caring for someone',
  'Cost',
  'Given a lift',
  'My usual way',
  'Other',
] as const

export type Reason = (typeof REASONS)[number]