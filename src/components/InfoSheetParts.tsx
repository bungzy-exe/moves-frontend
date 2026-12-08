import { Link } from 'react-router'
import chevronRight from '../assets/icon-chevron-right.svg'
import warningIcon from '../assets/icon-warning.svg'
import './InfoSheet.css'

export function SheetWarning({ children }: { children: string }) {
  return (
    <p className="info-sheet__warning">
      <span
        className="info-sheet__warning-icon"
        aria-hidden="true"
        style={{ maskImage: `url("${warningIcon}")`, WebkitMaskImage: `url("${warningIcon}")` }}
      />
      <span>{children}</span>
    </p>
  )
}

export function MethodsLink() {
  return (
    <Link className="info-sheet__link" to="/methods">
      <img src={chevronRight} alt="" width={20} height={20} />
      Methods and sources
    </Link>
  )
}
