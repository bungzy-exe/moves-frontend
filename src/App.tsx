import { Route, Routes } from 'react-router'
import CreateAccountPage from './pages/CreateAccountPage'
import JourneyDetailsPage from './pages/JourneyDetailsPage'
import LoginPage from './pages/LoginPage'
import NewJourneyPage from './pages/NewJourneyPage'
import SetupPage from './pages/SetupPage'
import SignedInPage from './pages/SignedInPage'
import TodayPage from './pages/TodayPage'
import WelcomePage from './pages/WelcomePage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<WelcomePage />} />
      <Route path="/register" element={<CreateAccountPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/setup" element={<SetupPage />} />
      <Route path="/today" element={<TodayPage />} />
      <Route path="/journeys/new" element={<NewJourneyPage />} />
      <Route path="/journeys/:id" element={<JourneyDetailsPage />} />
      <Route path="/journeys/:id/edit" element={<NewJourneyPage />} />
      <Route path="/review" element={<SignedInPage title="Review" />} />
      <Route path="/reflect" element={<SignedInPage title="Reflect" />} />
      <Route path="/me" element={<SignedInPage title="Me" />} />
    </Routes>
  )
}