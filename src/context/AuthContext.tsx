import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react";
import { apiLogin, apiLogout, apiRegister, apiGetMe } from "@/services/authService";
import type { AuthUser } from "@/services/authService";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface User {
  id: number;
  name: string;      // mapped from AuthUser.fullName
  email: string;
  phoneNumber?: string;
  avatar?: string;
  role?: string;
  loyaltyPoints?: number;
  cinemaId?: number; // which cinema this admin manages
}

const toUser = (u: AuthUser): User => ({
  id:            u.id,
  name:          u.fullName,
  email:         u.email,
  phoneNumber:   u.phoneNumber,
  avatar:        u.avatar,
  role:          u.role,
  loyaltyPoints: u.loyaltyPoints,
  cinemaId:      u.cinemaId,
});

interface AuthContextValue {
  user: User | null;
  login: (email: string, password: string, name?: string, phone?: string) => Promise<boolean>;
  logout: () => void;
  isLoggedIn: boolean;
}

// ─── Context ──────────────────────────────────────────────────────────────────
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// ─── Provider ─────────────────────────────────────────────────────────────────
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem("cinex_user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  // Restore session from token on mount
  useEffect(() => {
    const token = localStorage.getItem("cinex_token");
    if (token && !user) {
      apiGetMe()
        .then((u) => {
          const mapped = toUser(u);
          localStorage.setItem("cinex_user", JSON.stringify(mapped));
          setUser(mapped);
        })
        .catch(() => {
          localStorage.removeItem("cinex_token");
          localStorage.removeItem("cinex_user");
        });
    }
  }, []);

  const login = useCallback(async (
    email: string,
    password: string,
    name?: string,
    phone?: string,
  ): Promise<boolean> => {
    try {
      const res = name
        ? await apiRegister({ fullName: name, email, password, phoneNumber: phone })
        : await apiLogin({ email, password });

      const mapped = toUser(res.user);
      localStorage.setItem("cinex_token", res.token);
      localStorage.setItem("cinex_user", JSON.stringify(mapped));
      setUser(mapped);
      return true;
    } catch (err: unknown) {
      console.error("[AuthContext] login/register failed:", err);
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    try { await apiLogout(); } catch { /* ignore */ }
    localStorage.removeItem("cinex_token");
    localStorage.removeItem("cinex_user");
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoggedIn: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

// ─── Hook ─────────────────────────────────────────────────────────────────────
export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
};
