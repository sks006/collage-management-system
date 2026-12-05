"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { authService } from "@/services/auth.service";

export interface UserSession {
  id: string;
  name: string;
  email: string;
  roles: string[];
  phone?: string;
}

interface AuthContextValue {
  user: UserSession | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password?: string, role?: string) => Promise<void>;
  loginWithKeycloak: () => void;
  signup: (userData: { name: string; email: string; role: string; phone?: string }) => Promise<void>;
  registerUser: (data: {
    email: string;
    password?: string;
    fullName: string;
    requestedRole: string;
    referenceNo?: string;
    phone?: string;
  }) => Promise<{ success: boolean; message: string; email: string }>;
  verifyUserOtp: (data: { email: string; otp: string }) => Promise<any>;
  resendOtp: (email: string) => Promise<any>;
  logout: () => void;
  setSession: (user: UserSession | null, token?: string | null, refreshToken?: string | null) => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

const STORAGE_KEY = "sms_active_user";
const TOKEN_KEY = "sms_access_token";
const REFRESH_TOKEN_KEY = "sms_refresh_token";
const INSTITUTIONAL_ROLES = ["ADMIN", "PRINCIPAL", "TEACHER", "FINANCE", "OFFICE", "STUDENT", "PARENT"];

function normalizeRoles(rawRoles?: string[], fallbackRole?: string): string[] {
  const list = Array.isArray(rawRoles) ? rawRoles : [];
  const filtered = list.filter((r) => INSTITUTIONAL_ROLES.includes(r));
  if (filtered.length > 0) return filtered;
  const cleaned = list.filter(
    (r) => !["offline_access", "uma_authorization"].includes(r) && !r.startsWith("default-roles-"),
  );
  if (cleaned.length > 0) return cleaned;
  return [fallbackRole || "USER"];
}

function syncAccessCookie(token: string | null) {
  if (typeof document === "undefined") return;
  if (token) {
    document.cookie = `${TOKEN_KEY}=${token}; path=/; SameSite=Lax`;
  } else {
    document.cookie = `${TOKEN_KEY}=; path=/; Max-Age=0; SameSite=Lax`;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Initialize user to NULL strictly as required by specification
  const [user, setUser] = React.useState<UserSession | null>(null);
  const [token, setToken] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const router = useRouter();

  const setSession = React.useCallback(
    (newUser: UserSession | null, accessToken?: string | null, refreshToken?: string | null) => {
      const normalizedUser = newUser
        ? { ...newUser, roles: normalizeRoles(newUser.roles) }
        : null;
      setUser(normalizedUser);
      if (typeof window !== "undefined") {
        if (normalizedUser) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizedUser));
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
        if (accessToken) {
          localStorage.setItem(TOKEN_KEY, accessToken);
          setToken(accessToken);
          syncAccessCookie(accessToken);
        } else if (accessToken === null) {
          localStorage.removeItem(TOKEN_KEY);
          setToken(null);
          syncAccessCookie(null);
        }
        if (refreshToken) {
          localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
        } else if (refreshToken === null) {
          localStorage.removeItem(REFRESH_TOKEN_KEY);
        }
      }
    },
    [],
  );

  // Hydrate user session from stored token & verify with live backend GET /api/v1/auth/me
  React.useEffect(() => {
    let isCancelled = false;

    async function hydrate() {
      try {
        let storedToken = typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
        const storedRefresh =
          typeof window !== "undefined" ? localStorage.getItem(REFRESH_TOKEN_KEY) : null;

        if (!storedToken && storedRefresh) {
          try {
            const refreshed = await authService.refresh(storedRefresh);
            if (!isCancelled && refreshed?.accessToken) {
              storedToken = refreshed.accessToken;
              localStorage.setItem(TOKEN_KEY, refreshed.accessToken);
              if (refreshed.refreshToken) {
                localStorage.setItem(REFRESH_TOKEN_KEY, refreshed.refreshToken);
              }
              syncAccessCookie(refreshed.accessToken);
            }
          } catch {
            localStorage.removeItem(REFRESH_TOKEN_KEY);
          }
        }

        if (storedToken) {
          setToken(storedToken);
          syncAccessCookie(storedToken);
          // Verify with live backend via single gateway
          try {
            const data = await authService.me();
            if (!isCancelled && data) {
              const u = data.user || data;
              const liveUser: UserSession = {
                id: u.id || u.sub || "user",
                name: u.name || data.profile?.nameEn || u.email?.split("@")[0] || "User",
                email: u.email || data.profile?.email || "",
                roles: normalizeRoles(u.roles, data.profile?.role),
                phone: data.profile?.phone,
              };
              setUser(liveUser);
              localStorage.setItem(STORAGE_KEY, JSON.stringify(liveUser));
            }
          } catch {
            // Try silent refresh once if access token expired
            let recovered = false;
            if (storedRefresh) {
              try {
                const refreshed = await authService.refresh(storedRefresh);
                if (!isCancelled && refreshed?.accessToken && refreshed?.user) {
                  recovered = true;
                  setSession(refreshed.user, refreshed.accessToken, refreshed.refreshToken);
                }
              } catch {
                recovered = false;
              }
            }

            if (!recovered && !isCancelled) {
              setUser(null);
              setToken(null);
              localStorage.removeItem(STORAGE_KEY);
              localStorage.removeItem(TOKEN_KEY);
              localStorage.removeItem(REFRESH_TOKEN_KEY);
              syncAccessCookie(null);
            }
          }
        } else {
          // Never trust stale sms_active_user without a valid access token
          if (typeof window !== "undefined") {
            localStorage.removeItem(STORAGE_KEY);
            syncAccessCookie(null);
          }
          if (!isCancelled) {
            setUser(null);
            setToken(null);
          }
        }
      } catch {
        // Network or parse issue
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    }

    hydrate();

    return () => {
      isCancelled = true;
    };
  }, [setSession]);

  const loginWithKeycloak = React.useCallback(() => {
    const keycloakUrl = process.env.NEXT_PUBLIC_KEYCLOAK_URL || "http://localhost:8080";
    const realm = process.env.NEXT_PUBLIC_KEYCLOAK_REALM || "sms";
    const clientId = process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID || "sms-web";
    const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
    const redirectUri = encodeURIComponent(`${origin}/callback`);
    const state = encodeURIComponent(Math.random().toString(36).substring(2));

    const authUrl = `${keycloakUrl}/realms/${realm}/protocol/openid-connect/auth?client_id=${clientId}&response_type=code&scope=openid%20profile%20email&redirect_uri=${redirectUri}&state=${state}`;
    window.location.href = authUrl;
  }, []);

  const login = React.useCallback(
    async (email: string, password?: string, role = "ADMIN") => {
      const json = await authService.login({ email, password, requestedRole: role });

      if (json.user && json.accessToken) {
        setSession(json.user, json.accessToken, json.refreshToken || null);
        router.push("/");
        return;
      }

      if (json.accessToken) {
        const authedUser: UserSession = {
          id: json.user?.id || email,
          email,
          name: json.user?.name || email.split("@")[0],
          roles: json.user?.roles || [role],
        };
        setSession(authedUser, json.accessToken, json.refreshToken || null);
        router.push("/");
      }
    },
    [router, setSession],
  );

  const signup = React.useCallback(
    async (data: { name: string; email: string; role: string; phone?: string }) => {
      const newUser: UserSession = {
        id: Math.random().toString(36).substring(2, 10),
        name: data.name,
        email: data.email,
        roles: [data.role],
        phone: data.phone,
      };

      setSession(newUser);
      router.push("/");
    },
    [router, setSession],
  );

  const registerUser = React.useCallback(
    async (data: {
      email: string;
      password?: string;
      fullName: string;
      requestedRole: string;
      referenceNo?: string;
      phone?: string;
    }) => {
      return authService.register(data);
    },
    [],
  );

  const verifyUserOtp = React.useCallback(
    async (data: { email: string; otp: string }) => {
      const json = await authService.verifyOtp(data);
      if (json.tokens?.accessToken && json.user) {
        setSession(json.user, json.tokens.accessToken, json.tokens.refreshToken || null);
      }
      return json;
    },
    [setSession],
  );

  const resendOtp = React.useCallback(async (email: string) => {
    return authService.resendOtp(email);
  }, []);

  const logout = React.useCallback(() => {
    setSession(null, null, null);
    router.push("/login");
  }, [router, setSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        isLoading,
        login,
        loginWithKeycloak,
        signup,
        registerUser,
        verifyUserOtp,
        resendOtp,
        logout,
        setSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
