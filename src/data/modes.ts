import bikeIcon from '../assets/icon-mode-bike.svg'
import busIcon from '../assets/icon-mode-bus.svg'
import carIcon from '../assets/icon-mode-car.svg'
import trainIcon from '../assets/icon-mode-train.svg'
import tramIcon from '../assets/icon-mode-tram.svg'
import walkIcon from '../assets/icon-mode-walk.svg'

export type Mode = 'walk' | 'bike' | 'bus' | 'train' | 'tram' | 'car'

export const MODES: { id: Mode; label: string; icon: string }[] = [
  { id: 'walk', label: 'Walk', icon: walkIcon },
  { id: 'bike', label: 'Bike', icon: bikeIcon },
  { id: 'bus', label: 'Bus', icon: busIcon },
  { id: 'train', label: 'Train', icon: trainIcon },
  { id: 'tram', label: 'Tram', icon: tramIcon },
  { id: 'car', label: 'Car', icon: carIcon },
]

export function modeInfo(mode: Mode) {
  return MODES.find((item) => item.id === mode) ?? MODES[0]
}

export type Day = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export const DAYS: { id: Day; short: string; long: string }[] = [
  { id: 'mon', short: 'Mo', long: 'Monday' },
  { id: 'tue', short: 'Tu', long: 'Tuesday' },
  { id: 'wed', short: 'We', long: 'Wednesday' },
  { id: 'thu', short: 'Th', long: 'Thursday' },
  { id: 'fri', short: 'Fr', long: 'Friday' },
  { id: 'sat', short: 'Sa', long: 'Saturday' },
  { id: 'sun', short: 'Su', long: 'Sunday' },
]