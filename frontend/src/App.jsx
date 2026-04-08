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

// Layout
import Layout from './components/layout/Layout';
import { ThemeProvider } from './context/ThemeContext';

function App() {
  const [user, setUser] = useState(null);
  
  useEffect(() => {
    const token = localStorage.getItem('roammate_token');
    const storedUser = localStorage.getItem('roammate_user');
    if (token && storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const handleLogin = (userData, token) => {
    localStorage.setItem('roammate_token', token);
    localStorage.setItem('roammate_user', JSON.stringify(userData));
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('roammate_token');
    localStorage.removeItem('roammate_user');
    setUser(null);
  };

  return (
    <ThemeProvider>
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
