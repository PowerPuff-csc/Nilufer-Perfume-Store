import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { getMe, login as loginRequest, logout as logoutRequest, register as registerRequest, updateProfile as updateProfileRequest } from "../api/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    getMe()
      .then((current) => {
        if (active) {
          setUser(current);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const login = async (payload) => {
    const nextUser = await loginRequest(payload);
    setUser(nextUser);
    return nextUser;
  };

  const register = async (payload) => {
    const nextUser = await registerRequest(payload);
    setUser(nextUser);
    return nextUser;
  };

  const logout = async () => {
    await logoutRequest();
    setUser(null);
  };

  const updateProfile = async (payload) => {
    const nextUser = await updateProfileRequest(payload);
    setUser(nextUser);
    return nextUser;
  };

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      logout,
      updateProfile,
    }),
    [user, loading],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
