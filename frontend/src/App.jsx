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

// Layout
import Layout from './components/layout/Layout';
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
          </Routes>
        </div>
      </Router>
    </ThemeProvider>
  );
}

export default App;
