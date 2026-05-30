import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';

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

function App() {
  const { user, loginUser: handleLogin, logoutUser: handleLogout } = useUser();

  return (
    <ThemeProvider>
      <Toaster position="bottom-right" />
      <Router>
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
            path="/itinerary/:tripId"
            element={
              <ProtectedRoute user={user}>
                <Layout user={user} onLogout={handleLogout}>
                  <ItineraryPage />
                </Layout>
              </ProtectedRoute>
            }
          />
          </Routes>
          {user && <TravelDNAModal open={user.travelDNA === null || user.travelDNA === undefined || user.travelDNA === ''} />}
        </div>
      </Router>
    </ThemeProvider>
  );
}

export default App;
