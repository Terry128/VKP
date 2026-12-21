import { useState } from 'react';
import { AuthContext } from './useAuth';
import { authAPI } from '../services/api';

function readSession() {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (!token || !storedUser) return null;
    try {
        const user = JSON.parse(storedUser);
        return user ? { token, user } : null;
    } catch {
        return null;
    }
}

export const AuthProvider = ({ children }) => {
    const [session, setSession] = useState(readSession);

    const saveSession = ({ token, user }) => {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        setSession({ token, user });
        return user;
    };

    const login = async (username, password) => {
        const response = await authAPI.login({ username, password });
        return saveSession(response.data);
    };

    const register = async (data) => {
        const response = await authAPI.register(data);
        return saveSession(response.data);
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setSession(null);
    };

    const value = {
        user: session?.user ?? null,
        token: session?.token ?? null,
        login,
        register,
        logout,
        isAuthenticated: Boolean(session)
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
