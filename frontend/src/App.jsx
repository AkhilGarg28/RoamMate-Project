import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';

// Pages
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import Discover from './pages/Discover';
import Messenger from './pages/Messenger';
import CreateTrip from './pages/CreateTrip';
import EditProfile from './pages/EditProfile';
import UserProfile from './pages/UserProfile';
import Dashboard from './pages/Dashboard';
import AITripPlanner from './pages/AITripPlanner';
import Experiences from './pages/Experiences';
import TravelPassport from './pages/TravelPassport';
import TravelDNAQuiz from './pages/TravelDNAQuiz';
import ProSubscription from './pages/ProSubscription';
import VerifyIdentity from './pages/VerifyIdentity';
import ItineraryPage from './pages/ItineraryPage';
import MemoryBoard from './pages/MemoryBoard';
import AdminVerify from './pages/AdminVerify';

// Layout
import Layout from './components/layout/Layout';
import ChatWidget from './components/ChatWidget';
import TravelDNAModal from './components/modals/TravelDNAModal';
import { ThemeProvider } from './context/ThemeContext';
import { useUser } from './context/UserContext';
import { Toaster } from 'react-hot-toast';

// A route wrapper that redirects to /quiz if user exists but has not set up their Travel DNA
function ProtectedRoute({ user, children }) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!user.travelDNA) {
    return <Navigate to="/quiz" replace />;
  }
  return children;
}

function AppContent() {
  const { user, loginUser: handleLogin, logoutUser: handleLogout } = useUser();
  const location = useLocation();
  const onQuizRoute = location.pathname === '/quiz' || location.pathname === '/travel-dna-quiz';

  return (
    <div className="app-container">
      <Routes>
          {/* Public Route */}
          <Route 
            path="/login" 
            element={!user ? <AuthPage onLogin={handleLogin} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/signup" 
            element={!user ? <AuthPage onLogin={handleLogin} /> : <Navigate to="/" />} 
          />

          {/* Public / Landing Route & Protected App Context */}
          <Route 
            path="/" 
            element={
              user ? (
                user.travelDNA ? (
                  <Discover user={user} onLogout={handleLogout} />
                ) : (
                  <Navigate to="/quiz" replace />
                )
              ) : <LandingPage />
            } 
          />
          
          <Route 
            path="/messages" 
            element={
              <ProtectedRoute user={user}>
                <Layout user={user} onLogout={handleLogout}>
                  <Messenger user={user} />
                </Layout>
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/create-trip" 
            element={
              <ProtectedRoute user={user}>
                <Layout user={user} onLogout={handleLogout}>
                  <CreateTrip user={user} />
                </Layout>
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/edit-profile" 
            element={
              <ProtectedRoute user={user}>
                 <EditProfile user={user} onLogout={handleLogout} />
              </ProtectedRoute>
            } 
          />

          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute user={user}>
                 <Dashboard user={user} onLogout={handleLogout} />
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/user/:id" 
            element={ <UserProfile user={user} onLogout={handleLogout} /> } 
          />

          {/* New Routes */}
          <Route 
            path="/plan" 
            element={
              <ProtectedRoute user={user}>
                <Layout user={user} onLogout={handleLogout}>
                  <AITripPlanner user={user} />
                </Layout>
              </ProtectedRoute>
            } 
          />

          <Route 
            path="/experiences" 
            element={
              <ProtectedRoute user={user}>
                <Layout user={user} onLogout={handleLogout}>
                  <Experiences user={user} />
                </Layout>
              </ProtectedRoute>
            } 
          />

          <Route 
            path="/passport" 
            element={
              <ProtectedRoute user={user}>
                <Layout user={user} onLogout={handleLogout}>
                  <TravelPassport user={user} />
                </Layout>
              </ProtectedRoute>
            } 
          />

          <Route 
            path="/quiz" 
            element={
              user ? <TravelDNAQuiz /> : <Navigate to="/login" replace />
            } 
          />

          <Route
            path="/travel-dna-quiz"
            element={
              user ? <TravelDNAQuiz /> : <Navigate to="/login" replace />
            }
          />

          <Route 
            path="/subscription" 
            element={
              <ProtectedRoute user={user}>
                <Layout user={user} onLogout={handleLogout}>
                  <ProSubscription user={user} />
                </Layout>
              </ProtectedRoute>
            } 
          />

          <Route
            path="/pro"
            element={
              <ProtectedRoute user={user}>
                <Layout user={user} onLogout={handleLogout}>
                  <ProSubscription user={user} />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/memories"
            element={
              <ProtectedRoute user={user}>
                <Layout user={user} onLogout={handleLogout}>
                  <MemoryBoard />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/memories/:tripId"
            element={
              <ProtectedRoute user={user}>
                <Layout user={user} onLogout={handleLogout}>
                  <MemoryBoard />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/verify"
            element={
              <ProtectedRoute user={user}>
                <Layout user={user} onLogout={handleLogout}>
                  <AdminVerify />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route 
            path="/verify-identity" 
            element={
              <ProtectedRoute user={user}>
                <Layout user={user} onLogout={handleLogout}>
                  <VerifyIdentity />
                </Layout>
              </ProtectedRoute>
            } 
          />

          <Route
            path="/discover"
            element={<Navigate to="/" replace />}
          />

          <Route
            path="/analytics"
            element={
              <ProtectedRoute user={user}>
                <Dashboard user={user} onLogout={handleLogout} initialTab="analytics" />
              </ProtectedRoute>
            }
          />

          <Route
            path="/itinerary/:tripId"
            element={
              <ProtectedRoute user={user}>
                <Layout user={user} onLogout={handleLogout}>
                  <ItineraryPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          {user && user.travelDNA && <ChatWidget />}
          {user && !onQuizRoute && <TravelDNAModal open={user.travelDNA === null || user.travelDNA === undefined || user.travelDNA === ''} />}
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <Toaster position="bottom-right" />
      <Router>
        <AppContent />
      </Router>
    </ThemeProvider>
  );
}

export default App;
