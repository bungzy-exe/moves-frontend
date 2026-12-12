import { Link } from 'react-router'
import logoSmall from '../assets/logo-symbol.svg'
import './AppBar.css'

type AppBarProps = {
  email: string | null
}

function initialsFrom(email: string) {
  const name = email.split('@')[0]
  const parts = name.split(/[._-]+/).filter(Boolean)
  const letters = parts.length >= 2 ? parts[0][0] + parts[1][0] : name.slice(0, 2)
  return letters.toUpperCase()
}

export default function AppBar({ email }: AppBarProps) {
  return (
    <header className="app-bar">
      <span className="app-bar__brand">
        <img src={logoSmall} alt="" width={24} height={24} />
        <span className="app-bar__wordmark">moves</span>
      </span>
      <Link className="app-bar__avatar" to="/me" aria-label="Me">
        <span className="app-bar__initials">{email ? initialsFrom(email) : ''}</span>
      </Link>
    </header>
  )
}