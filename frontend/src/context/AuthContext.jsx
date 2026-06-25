import React, { createContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';
import api from '../services/api';
import {
  normalizeUser,
  saveRegisteredUser as persistRegisteredUser,
  setCurrentUser,
  subscribeToRealtime
} from '../services/realtimeStore';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
      const parsedUser = normalizeUser(JSON.parse(storedUser));
      setUser(parsedUser);
      setLoading(false);
      return;
    }

    const token = localStorage.getItem('accessToken');
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      authService.getProfile()
        .then(setUser)
        .catch(() => logout())
        .finally(() => setLoading(false));
    } else setLoading(false);
  }, []);

  useEffect(() => subscribeToRealtime(['currentUser'], () => {
    const storedUser = localStorage.getItem('currentUser');
    setUser(storedUser ? normalizeUser(JSON.parse(storedUser)) : null);
  }), []);

  const completeLogin = (data) => {
    const nextUser = normalizeUser(data.user);
    if (data.accessToken) {
      localStorage.setItem('accessToken', data.accessToken);
      api.defaults.headers.common['Authorization'] = `Bearer ${data.accessToken}`;
    }
    if (data.refreshToken) {
      localStorage.setItem('refreshToken', data.refreshToken);
    }
    setCurrentUser(nextUser);
    setUser(nextUser);
    return { ...data, user: nextUser };
  };

  const login = async (email, password, role) => {
    const data = await authService.login(email, password, role);
    if (data.accessToken) return completeLogin(data);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    delete api.defaults.headers.common['Authorization'];
    setUser(null);
  };

  const updateUser = (updates) => {
    const previousEmail = user?.email;
    const nextUser = setCurrentUser({ ...(user || {}), ...updates });
    persistRegisteredUser(nextUser, null, previousEmail);
    setUser(nextUser);
    return nextUser;
  };

  return <AuthContext.Provider value={{ user, setUser, loading, login, completeLogin, updateUser, logout }}>{children}</AuthContext.Provider>;
};
