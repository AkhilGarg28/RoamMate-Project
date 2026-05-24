import React, { createContext, useState, useEffect, useContext } from 'react';

const UserContext = createContext();

export const useUser = () => useContext(UserContext);

// Decode JWT payload without verifying signature (client-side check only)
const isTokenExpired = (token) => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    // exp is in seconds; Date.now() is in ms
    return payload.exp * 1000 < Date.now();
  } catch {
    return true; // Treat malformed tokens as expired
  }
};

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Restore user session on mount
    const token = localStorage.getItem('roammate_token');
    const storedUser = localStorage.getItem('roammate_user');
    if (token && storedUser) {
      // Clear session if token is already expired
      if (isTokenExpired(token)) {
        localStorage.removeItem('roammate_token');
        localStorage.removeItem('roammate_user');
        return;
      }
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error("Failed to parse user from local storage", e);
      }
    }
  }, []);

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('roammate_user', JSON.stringify(updatedUser));
  };

  const loginUser = (userData, token) => {
    localStorage.setItem('roammate_token', token);
    localStorage.setItem('roammate_user', JSON.stringify(userData));
    setUser(userData);
  };

  const logoutUser = () => {
    localStorage.removeItem('roammate_token');
    localStorage.removeItem('roammate_user');
    setUser(null);
  };

  return (
    <UserContext.Provider value={{ user, setUser: updateUser, loginUser, logoutUser }}>
      {children}
    </UserContext.Provider>
  );
};
