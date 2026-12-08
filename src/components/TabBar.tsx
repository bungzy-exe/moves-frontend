import { NavLink, useLocation } from 'react-router'
import meIcon from '../assets/icon-tab-me.svg'
import reflectIcon from '../assets/icon-tab-reflect.svg'
import reviewIcon from '../assets/icon-tab-review.svg'
import todayIcon from '../assets/icon-tab-today.svg'
import './TabBar.css'

const TABS = [
  { to: '/today', label: 'Today', icon: todayIcon },
  { to: '/review', label: 'Review', icon: reviewIcon },
  { to: '/reflect', label: 'Reflect', icon: reflectIcon },
  { to: '/me', label: 'Me', icon: meIcon },
]

export default function TabBar() {
  const { pathname } = useLocation()
  const onDays = pathname === '/days' || pathname.startsWith('/days/')
  const onInfo = pathname === '/emissions' || pathname === '/methods'

  return (
    <nav className="tab-bar" aria-label="Main">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            isActive || (onDays && tab.to === '/today') || (onInfo && tab.to === '/me')
              ? 'tab-bar__tab tab-bar__tab--active'
              : 'tab-bar__tab'
          }
        >
          <span
            className="tab-bar__icon"
            aria-hidden="true"
            style={{ maskImage: `url("${tab.icon}")`, WebkitMaskImage: `url("${tab.icon}")` }}
          />
          {tab.label}
        </NavLink>
      ))}
    </nav>
  )
}