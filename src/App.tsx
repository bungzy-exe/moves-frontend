import { Route, Routes } from 'react-router'
import CreateAccountPage from './pages/CreateAccountPage'
import DaysToRecordPage from './pages/DaysToRecordPage'
import EmissionsInfoPage from './pages/EmissionsInfoPage'
import JourneyDetailsPage from './pages/JourneyDetailsPage'
import LoginPage from './pages/LoginPage'
import MethodsPage from './pages/MethodsPage'
import NewJourneyPage from './pages/NewJourneyPage'
import PastDayPage from './pages/PastDayPage'
import ReflectPage from './pages/ReflectPage'
import ReviewJourneysPage from './pages/ReviewJourneysPage'
import ReviewPage from './pages/ReviewPage'
import SetupPage from './pages/SetupPage'
import SignedInPage from './pages/SignedInPage'
import TodayPage from './pages/TodayPage'
import UsualJourneyPage from './pages/UsualJourneyPage'
import WelcomePage from './pages/WelcomePage'
import MyPlacesPage from './pages/MyPlacesPage'
import UpcomingPage from './pages/UpcomingPage'
import ProblemScreen from './components/ProblemScreen'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<WelcomePage />} />
      <Route path="/register" element={<CreateAccountPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/setup/places" element={<MyPlacesPage />} />
      <Route path="/setup" element={<SetupPage />} />
      <Route path="/today" element={<TodayPage />} />
      <Route path="/days" element={<DaysToRecordPage />} />
      <Route path="/days/:date" element={<PastDayPage />} />
      <Route path="/journeys/new" element={<NewJourneyPage />} />
      <Route path="/journeys/:id" element={<JourneyDetailsPage />} />
      <Route path="/journeys/:id/edit" element={<NewJourneyPage />} />
      <Route path="/upcoming" element={<UpcomingPage />} />
      <Route path="/usual/:id" element={<UsualJourneyPage />} />
      <Route path="/review" element={<ReviewPage />} />
      <Route path="/review/journeys" element={<ReviewJourneysPage />} />
      <Route path="/reflect" element={<ReflectPage />} />
      <Route path="/me" element={<SignedInPage title="Me" />} />
      <Route path="/emissions" element={<EmissionsInfoPage />} />
      <Route path="/methods" element={<MethodsPage />} />
      <Route
        path="*"
        element={
          <ProblemScreen
            title="This page doesn’t exist"
            body="The link may be old or mistyped. Your journal is safe."
          />
        }
      />
      
    </Routes>
  )
}