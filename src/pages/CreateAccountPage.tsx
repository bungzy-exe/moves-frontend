import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { register } from '../api/auth'
import BackButton from '../components/BackButton'
import Banner from '../components/Banner'
import Button from '../components/Button'
import TextField from '../components/TextField'
import './CreateAccountPage.css'

type FieldErrors = { email?: string; password?: string }

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PASSWORD_HELPER = 'At least 8 characters.'

function validate(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {}
  if (!EMAIL_PATTERN.test(email.trim())) {
    errors.email = 'Enter a valid email, like name@example.com.'
  }
  if (password.length < 8) {
    errors.password = PASSWORD_HELPER
  }
  return errors
}

export default function CreateAccountPage() {
  const navigate = useNavigate()
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [unreachable, setUnreachable] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const newErrors = validate(email, password)
    setErrors(newErrors)
    setUnreachable(false)

    if (newErrors.email) {
      emailRef.current?.focus()
      return
    }
    if (newErrors.password) {
      passwordRef.current?.focus()
      return
    }

    setSubmitting(true)
    const result = await register(email.trim(), password)
    setSubmitting(false)

    if (result === 'ok') {
      navigate('/setup/places', { replace: true })
    } else if (result === 'email-in-use') {
      setErrors({ email: 'An account with this email already exists.' })
      emailRef.current?.focus()
    } else if (result === 'invalid') {
      setErrors(validate(email, password))
    } else {
      setUnreachable(true)
    }
  }

  return (
    <div className="create-account">
      <header className="create-account__bar">
        <BackButton disabled={submitting} />
      </header>

      <form className="create-account__content" onSubmit={handleSubmit} noValidate>
        <div className="create-account__form">
          <h1 className="create-account__title">Create account</h1>

          {unreachable && (
            <Banner title="Couldn’t create your account" body="Check your connection and try again." />
          )}

          <div className="create-account__fields">
            <TextField
              id="email"
              label="Email"
              type="email"
              placeholder="name@example.com"
              autoComplete="email"
              error={errors.email}
              readOnly={submitting}
              inputRef={emailRef}
              value={email}
              onChange={(value) => {
                setEmail(value)
                setErrors({ ...errors, email: undefined })
              }}
            />
            <TextField
              id="password"
              label="Password"
              type="password"
              placeholder="Choose a password"
              helper={PASSWORD_HELPER}
              autoComplete="new-password"
              canReveal={password.length > 0}
              error={errors.password}
              readOnly={submitting}
              inputRef={passwordRef}
              value={password}
              onChange={(value) => {
                setPassword(value)
                setErrors({ ...errors, password: undefined })
              }}
            />
            <p className="create-account__note">
              Moves saves your email, journeys and the places you choose. It doesn’t automatically
              track your location.
            </p>
          </div>
        </div>

        <div className="create-account__actions">
          <Button type="submit">{submitting ? 'Creating account…' : 'Create account'}</Button>
          <p className="create-account__switch">
            Already have an account?
            {submitting ? (
              <span className="create-account__switch-link create-account__switch-link--disabled">
                Log in
              </span>
            ) : (
              <Link className="create-account__switch-link" to="/login">
                Log in
              </Link>
            )}
          </p>
        </div>
      </form>
    </div>
  )
}