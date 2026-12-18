import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';

// Entry surfaces stay eager so first paint is never gated on a chunk.
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import Discover from './pages/Discover';

// Heavier / less-visited pages are code-split and loaded on demand.
const Messenger = lazy(() => import('./pages/Messenger'));
const CreateTrip = lazy(() => import('./pages/CreateTrip'));
const EditProfile = lazy(() => import('./pages/EditProfile'));
const UserProfile = lazy(() => import('./pages/UserProfile'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const AITripPlanner = lazy(() => import('./pages/AITripPlanner'));
const Experiences = lazy(() => import('./pages/Experiences'));
const TravelPassport = lazy(() => import('./pages/TravelPassport'));
const TravelDNAQuiz = lazy(() => import('./pages/TravelDNAQuiz'));
const ProSubscription = lazy(() => import('./pages/ProSubscription'));
const VerifyIdentity = lazy(() => import('./pages/VerifyIdentity'));
const ItineraryPage = lazy(() => import('./pages/ItineraryPage'));
const MemoryBoard = lazy(() => import('./pages/MemoryBoard'));
const AdminVerify = lazy(() => import('./pages/AdminVerify'));

// Layout
import Layout from './components/layout/Layout';
const ChatWidget = lazy(() => import('./components/ChatWidget'));
const TravelDNAModal = lazy(() => import('./components/modals/TravelDNAModal'));
import { ThemeProvider } from './context/ThemeContext';
import { useUser } from './context/UserContext';
import { Toaster } from 'react-hot-toast';

// Branded loader shown while a code-split page chunk arrives.
function AtlasLoader() {
  return (
    <div className="atlas-loader" role="status" aria-label="Loading">
      <div className="atlas-loader-compass" aria-hidden="true">
        <span className="material-symbols-outlined">explore</span>
      </div>
      <p className="atlas-loader-word">Charting your course…</p>
      <p className="atlas-loader-sub">RoamMate</p>
    </div>
  );
}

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
      <Suspense fallback={<AtlasLoader />}>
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
      </Suspense>
      <Suspense fallback={null}>
          {user && user.travelDNA && <ChatWidget />}
          {user && !onQuizRoute && <TravelDNAModal open={user.travelDNA === null || user.travelDNA === undefined || user.travelDNA === ''} />}
      </Suspense>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: 'rgba(14, 23, 38, 0.92)',
            color: '#f4efe6',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderRadius: '16px',
            backdropFilter: 'blur(16px)',
            boxShadow: '0 24px 56px rgba(0, 0, 0, 0.5)',
            fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
            fontSize: '0.9rem',
          },
          success: { iconTheme: { primary: '#2dd4bf', secondary: '#0a111c' } },
          error: { iconTheme: { primary: '#ff7a59', secondary: '#0a111c' } },
        }}
      />
      <Router>
        <AppContent />
      </Router>
    </ThemeProvider>
  );
}

export default App;
