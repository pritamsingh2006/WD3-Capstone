import { createContext, useContext, useState } from 'react';
import api from '../api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
  });

  const persist = (data) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
  };

  const login = async (email, password) => persist((await api.post('/auth/login', { email, password })).data);
  const register = async (name, email, password) =>
    persist((await api.post('/auth/register', { name, email, password })).data);
  const demoLogin = async () => persist((await api.post('/auth/demo-login')).data);
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, register, demoLogin, logout }}>{children}</AuthContext.Provider>;
}
