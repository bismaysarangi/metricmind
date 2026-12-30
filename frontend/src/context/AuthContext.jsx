import React, { createContext, useContext, useState, useEffect } from "react";
import { registerUser, loginUser, fetchCurrentUser } from "../api";

const AuthContext = createContext(null);

const TOKEN_KEY = "metricmind-auth-token";
const LEGACY_DEMO_KEY = "metricmind-demo-session";

function getInitials(name) {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role || "Business Analyst",
    initials: getInitials(u.name),
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      const token = localStorage.getItem(TOKEN_KEY);
      if (token) {
        try {
          const res = await fetchCurrentUser();
          if (res?.user) {
            setUser(formatUser(res.user));
          }
        } catch {
          localStorage.removeItem(TOKEN_KEY);
        } finally {
          setIsLoading(false);
        }
        return;
      }

      localStorage.removeItem(LEGACY_DEMO_KEY);
      setIsLoading(false);
    };

    init();
  }, []);

  const signIn = async ({ email, password }) => {
    try {
      const res = await loginUser(email, password);
      localStorage.setItem(TOKEN_KEY, res.access_token);
      const formatted = formatUser(res.user);
      setUser(formatted);
      return formatted;
    } catch (err) {
      throw new Error(
        err.response?.data?.detail || err.message || "Invalid email or password."
      );
    }
  };

  const signUp = async ({ name, email, password }) => {
    try {
      const res = await registerUser(name, email, password);
      localStorage.setItem(TOKEN_KEY, res.access_token);
      const formatted = formatUser(res.user);
      setUser(formatted);
      return formatted;
    } catch (err) {
      throw new Error(
        err.response?.data?.detail || err.message || "Registration failed."
      );
    }
  };

  const signOut = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(LEGACY_DEMO_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
