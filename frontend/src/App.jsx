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
                <Discover user={user} onLogout={handleLogout} />
              ) : <LandingPage />
            } 
          />
          
          <Route 
            path="/messages" 
            element={
              user ? (
                <Layout user={user} onLogout={handleLogout}>
                  <Messenger user={user} />
                </Layout>
              ) : <Navigate to="/login" />
            } 
          />
          
          <Route 
            path="/create-trip" 
            element={
              user ? (
                <Layout user={user} onLogout={handleLogout}>
                  <CreateTrip user={user} />
                </Layout>
              ) : <Navigate to="/login" />
            } 
          />
          
          <Route 
            path="/edit-profile" 
            element={
              user ? (
                 <EditProfile user={user} onLogout={handleLogout} />
              ) : <Navigate to="/login" />
            } 
          />

          <Route 
            path="/dashboard" 
            element={
              user ? (
                 <Dashboard user={user} onLogout={handleLogout} />
              ) : <Navigate to="/login" />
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
              user ? (
                <Layout user={user} onLogout={handleLogout}>
                  <AITripPlanner user={user} />
                </Layout>
              ) : <Navigate to="/login" />
            } 
          />

          <Route 
            path="/experiences" 
            element={
              user ? (
                <Layout user={user} onLogout={handleLogout}>
                  <Experiences user={user} />
                </Layout>
              ) : <Navigate to="/login" />
            } 
          />

          <Route 
            path="/passport" 
            element={
              user ? (
                <Layout user={user} onLogout={handleLogout}>
                  <TravelPassport user={user} />
                </Layout>
              ) : <Navigate to="/login" />
            } 
          />

          <Route 
            path="/quiz" 
            element={
              user ? (
                <Layout user={user} onLogout={handleLogout}>
                  <TravelDNAQuiz user={user} />
                </Layout>
              ) : <Navigate to="/login" />
            } 
          />

          <Route 
            path="/subscription" 
            element={
              user ? (
                <Layout user={user} onLogout={handleLogout}>
                  <ProSubscription user={user} />
                </Layout>
              ) : <Navigate to="/login" />
            } 
          />

          <Route 
            path="/verify-identity" 
            element={
              user ? (
                <Layout user={user} onLogout={handleLogout}>
                  <VerifyIdentity />
                </Layout>
              ) : <Navigate to="/login" />
            } 
          />

          <Route
            path="/itinerary/:tripId"
            element={
              user ? (
                <Layout user={user} onLogout={handleLogout}>
                  <ItineraryPage />
                </Layout>
              ) : <Navigate to="/login" />
            }
          />
          </Routes>

          {/* Global Components */}
          {user && <ChatWidget />}
          {user && <TravelDNAModal open={user.travelDNA === null || user.travelDNA === undefined || user.travelDNA === ''} />}
        </div>
      </Router>
    </ThemeProvider>
  );
}

export default App;
