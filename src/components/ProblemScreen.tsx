import { useEffect, useState } from 'react'
import { getCurrentUser } from '../api/auth'
import AppBar from './AppBar'
import Button from './Button'
import Logo from './Logo'
import './ProblemScreen.css'

type ProblemScreenProps = {
  title: string
  body: string
}

export default function ProblemScreen({ title, body }: ProblemScreenProps) {
  const [email, setEmail] = useState<string | null>(null)

  useEffect(() => {
    getCurrentUser().then((user) => setEmail(user?.email ?? null))
  }, [])

  return (
    <div className="problem">
      <AppBar email={email} />
      <main className="problem__content">
        <div className="problem__card">
          <Logo />
          <h1 className="problem__title">{title}</h1>
          <p className="problem__body">{body}</p>
        </div>
        <div>
          <Button onClick={() => window.location.assign('/today')}>Back to Today</Button>
        </div>
      </main>
    </div>
  )
}