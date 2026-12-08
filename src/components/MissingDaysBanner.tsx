import { Link } from 'react-router'
import chevronRight from '../assets/icon-chevron-right.svg'
import infoIcon from '../assets/icon-info.svg'
import './MissingDaysBanner.css'

type MissingDaysBannerProps = {
  dates: string[]
}

function shortDate(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

export default function MissingDaysBanner({ dates }: MissingDaysBannerProps) {
  if (dates.length === 0) return null
  const text =
    dates.length === 1
      ? `${shortDate(dates[0])} isn’t recorded yet`
      : `${dates.length} days aren’t recorded yet`

  return (
    <Link className="missing-days" to={dates.length === 1 ? `/days/${dates[0]}` : '/days'}>
      <span
        className="missing-days__icon"
        aria-hidden="true"
        style={{ maskImage: `url("${infoIcon}")`, WebkitMaskImage: `url("${infoIcon}")` }}
      />
      <span className="missing-days__text">{text}</span>
      <img src={chevronRight} alt="" width={20} height={20} />
    </Link>
  )
}
