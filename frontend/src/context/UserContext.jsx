import React, { createContext, useState, useContext } from 'react';

const UserContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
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

const readStoredUser = () => {
  const token = localStorage.getItem('roammate_token');
  const storedUser = localStorage.getItem('roammate_user');
  if (!token || !storedUser) return null;
  if (isTokenExpired(token)) {
    localStorage.removeItem('roammate_token');
    localStorage.removeItem('roammate_user');
    return null;
  }
  try {
    return JSON.parse(storedUser);
  } catch (e) {
    console.error("Failed to parse user from local storage", e);
    return null;
  }
};

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(() => readStoredUser());

  const updateUser = (updatedUser) => {
    setUser(prev => {
      const next = typeof updatedUser === 'function' ? updatedUser(prev) : updatedUser;
      if (next) {
        localStorage.setItem('roammate_user', JSON.stringify(next));
      } else {
        localStorage.removeItem('roammate_user');
      }
      return next;
    });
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
