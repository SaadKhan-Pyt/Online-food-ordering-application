import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { User } from "./types";

interface AuthContextType {
  token: string | null;
  user: User | null;
  loading: boolean;
  error: string | null;
  login: (username: string, passwordHash: string) => Promise<boolean>;
  registerUser: (username: string, email: string, passwordHash: string, phone: string) => Promise<boolean>;
  updateProfile: (address: string, phone: string) => Promise<boolean>;
  logout: () => void;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(localStorage.getItem("food_token"));
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("food_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch fresh profile state if we have a token
  useEffect(() => {
    if (token) {
      fetchProfile();
    }
  }, [token]);

  const fetchProfile = async () => {
    try {
      const response = await fetch("/api/auth/profile", {
        headers: {
          "Authorization": `Token ${token}`,
          "Content-Type": "application/json"
        }
      });
      if (response.ok) {
        const data = await response.json();
        setUser(data);
        localStorage.setItem("food_user", JSON.stringify(data));
      } else if (response.status === 401) {
        // Token expired/invalidated on backend
        logout();
      }
    } catch (err) {
      console.error("Failed to fetch user profile:", err);
    }
  };

  const login = async (username: string, secretText: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password: secretText })
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Login attempt failed.");
        setLoading(false);
        return false;
      }
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem("food_token", data.token);
      localStorage.setItem("food_user", JSON.stringify(data.user));
      setLoading(false);
      return true;
    } catch (err) {
      setError("Server connection failure. Please confirm the server is responsive.");
      setLoading(false);
      return false;
    }
  };

  const registerUser = async (username: string, email: string, secretText: string, phone: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password: secretText, phone })
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Registration attempt failed.");
        setLoading(false);
        return false;
      }
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem("food_token", data.token);
      localStorage.setItem("food_user", JSON.stringify(data.user));
      setLoading(false);
      return true;
    } catch (err) {
      setError("Server connection failure during sign up.");
      setLoading(false);
      return false;
    }
  };

  const updateProfile = async (address: string, phone: string): Promise<boolean> => {
    if (!token) return false;
    setLoading(true);
    try {
      const response = await fetch("/api/auth/profile", {
        method: "POST",
        headers: {
          "Authorization": `Token ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ address, phone })
      });
      const data = await response.json();
      if (response.ok) {
        setUser(data.user);
        localStorage.setItem("food_user", JSON.stringify(data.user));
        setLoading(false);
        return true;
      } else {
        setError(data.error || "Failed modification of profile.");
        setLoading(false);
        return false;
      }
    } catch (err) {
      setError("Server error when updating delivery settings profile.");
      setLoading(false);
      return false;
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("food_token");
    localStorage.removeItem("food_user");
  };

  const clearError = () => setError(null);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        error,
        login,
        registerUser,
        updateProfile,
        logout,
        clearError
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be consumed from inside an AuthProvider wrapper.");
  }
  return context;
};
