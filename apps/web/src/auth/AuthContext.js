import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../api/client";
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const refreshUser = async () => {
        try {
            const response = await api.getMe();
            setUser(response.user);
        }
        catch {
            setUser(null);
        }
        finally {
            setLoading(false);
        }
    };
    useEffect(() => {
        void refreshUser();
    }, []);
    const logout = async () => {
        await api.logout();
        setUser(null);
    };
    const value = {
        user,
        loading,
        refreshUser,
        logout,
        hasRole: (role) => user?.role === role
    };
    return _jsx(AuthContext.Provider, { value: value, children: children });
}
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within AuthProvider");
    }
    return context;
};
