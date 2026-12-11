import type { ReactNode } from 'react'
import { Link } from 'react-router'
import './Button.css'

type ButtonProps = {
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'neutral'
  size?: 'medium' | 'small'
  icon?: string
  href?: string
  type?: 'button' | 'submit'
  disabled?: boolean
  onClick?: () => void
}

export default function Button({
  children,
  variant = 'primary',
  size = 'medium',
  icon,
  href,
  type = 'button',
  disabled = false,
  onClick,
}: ButtonProps) {
  const className = `button button--${variant} button--${size}`
  const content = (
    <>
      {icon && <img className="button__icon" src={icon} alt="" />}
      {children}
    </>
  )

  if (href) {
    return (
      <Link className={className} to={href}>
        {content}
      </Link>
    )
  }

  return (
    <button className={className} type={type} disabled={disabled} onClick={onClick}>
      {content}
    </button>
  )
}