import React, { createContext, useState, useContext, useEffect } from 'react';
import apiService from '../services/api';
import notificationService from '../services/notificationService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      await apiService.init();

      if (apiService.token) {
        const userData = await apiService.getMe();
        setUser(userData);

        // Инициализация уведомлений после входа
        await notificationService.initialize();
      }
    } catch (error) {
      console.error('Ошибка загрузки пользователя:', error);
      await apiService.clearToken();
    } finally {
      setLoading(false);
    }
  };

  const login = async (phone, password) => {
    try {
      const data = await apiService.login(phone, password);
      setUser(data.user);

      // Инициализация уведомлений после входа
      await notificationService.initialize();

      return { success: true, user: data.user };
    } catch (error) {
      console.error('Ошибка входа:', error);
      return { success: false, error: error.message || 'Ошибка входа' };
    }
  };

  const logout = async () => {
    try {
      await notificationService.deleteToken();
      await apiService.logout();
      setUser(null);
    } catch (error) {
      console.error('Ошибка выхода:', error);
    }
  };

  const value = {
    user,
    loading,
    login,
    logout,
    isAdmin: user?.role === 'admin',
    isMaster: user?.role === 'master',
    isMechanic: user?.role === 'mechanic',
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export default AuthContext;
