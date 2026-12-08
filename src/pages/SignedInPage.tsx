import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { getCurrentUser, logOut, type User } from '../api/auth'
import Button from '../components/Button'
import TabBar from '../components/TabBar'
import './SignedInPage.css'

type SignedInPageProps = {
  title: string
}

export default function SignedInPage({ title }: SignedInPageProps) {
  const navigate = useNavigate()
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    getCurrentUser().then((currentUser) => {
      if (currentUser) {
        setUser(currentUser)
      } else {
        navigate('/login', { replace: true })
      }
    })
  }, [navigate])

  async function handleLogOut() {
    await logOut()
    navigate('/', { replace: true })
  }

  return (
    <main className="signed-in">
      <h1 className="signed-in__title">{title}</h1>
      <p className="signed-in__text">
        {user ? `Logged in as ${user.email}.` : 'Checking your session…'}
      </p>
      <p className="signed-in__text">This screen is a placeholder until we build it.</p>
      <Button variant="secondary" onClick={handleLogOut}>
        Log out
      </Button>
      <TabBar />
    </main>
  )
}