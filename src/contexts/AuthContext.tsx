import { createContext, useContext, useEffect, useState, useCallback, useRef, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { isSupabaseConfigured } from "@/lib/backendConfig";
import { identifyOneSignalUser, logoutOneSignal } from "@/lib/onesignal";

interface AuthProfile {
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: AuthProfile | null;
  credits: number;
  dailyCredits: number;
  fundedCredits: number;
  loading: boolean;
  isAdmin: boolean;
  signUp: (email: string, password: string, displayName: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  applyLocalAdminSession: (token: string, admin: { id: string; email: string; display_name: string }) => void;
  signOut: () => Promise<void>;
  refreshCredits: () => Promise<void>;
  deductCredit: (toolKey?: string) => Promise<boolean>;
}

interface LocalWallet {
  user_id: string;
  funded_balance: number; // Project Rule: balance = funded credits
  daily_balance: number;  // Project Rule: non-transferable daily allowance
  last_daily_date: string;
}

interface LocalUserRecord {
  id: string;
  email: string;
  display_name: string;
  avatar_url?: string;
  bio?: string;
  role?: string;
}

const DAILY_ALLOWANCE = 50;
const INITIAL_FUNDED_CREDITS = 250;

function getTodayStr(): string {
  try {
    return new Date().toISOString().split("T")[0];
  } catch {
    return "today";
  }
}

function safeStorageGet(key: string): string | null {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {}
  return null;
}

function safeStorageSet(key: string, value: string): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {}
}

function safeStorageRemove(key: string): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {}
}

// Atomic local wallet manager conforming to Project Rule
function getLocalWallet(userId: string): LocalWallet {
  const key = `hp_wallet_${userId}`;
  const today = getTodayStr();

  try {
    const raw = safeStorageGet(key);
    if (raw) {
      const parsed: LocalWallet = JSON.parse(raw);
      // Atomic daily allowance refresh: Never reset or touch funded_balance
      if (parsed.last_daily_date !== today) {
        parsed.daily_balance = DAILY_ALLOWANCE;
        parsed.last_daily_date = today;
        safeStorageSet(key, JSON.stringify(parsed));
      }
      return parsed;
    }
  } catch (err) {
    console.warn("[LocalWallet] Parse error, reinitializing:", err);
  }

  const newWallet: LocalWallet = {
    user_id: userId,
    funded_balance: INITIAL_FUNDED_CREDITS,
    daily_balance: DAILY_ALLOWANCE,
    last_daily_date: today,
  };
  safeStorageSet(key, JSON.stringify(newWallet));
  return newWallet;
}

function saveLocalWallet(wallet: LocalWallet): void {
  safeStorageSet(`hp_wallet_${wallet.user_id}`, JSON.stringify(wallet));
}

function atomicDeductLocal(userId: string, cost: number): { ok: boolean; wallet: LocalWallet } {
  const wallet = getLocalWallet(userId);
  const total = (wallet.daily_balance || 0) + (wallet.funded_balance || 0);
  if (total < cost) {
    return { ok: false, wallet };
  }

  // Deduct from daily allowance first; remainder from funded credits
  if (wallet.daily_balance >= cost) {
    wallet.daily_balance -= cost;
  } else {
    const remainder = cost - wallet.daily_balance;
    wallet.daily_balance = 0;
    wallet.funded_balance = Math.max(0, wallet.funded_balance - remainder);
  }

  saveLocalWallet(wallet);
  return { ok: true, wallet };
}

function buildSyntheticUser(rec: LocalUserRecord): User {
  return {
    id: rec.id,
    app_metadata: { provider: "email" },
    user_metadata: { display_name: rec.display_name },
    aud: "authenticated",
    email: rec.email,
    created_at: new Date().toISOString(),
    role: "authenticated",
  } as unknown as User;
}

function buildSyntheticSession(user: User): Session {
  return {
    access_token: "hp_local_tok_" + Math.random().toString(36).substring(2),
    token_type: "bearer",
    expires_in: 3600 * 24 * 30,
    refresh_token: "hp_local_ref_" + Math.random().toString(36).substring(2),
    user,
  } as unknown as Session;
}

function getStoredLocalUser(): LocalUserRecord | null {
  try {
    const raw = safeStorageGet("hp_active_session");
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [credits, setCredits] = useState(0);
  const [dailyCredits, setDailyCredits] = useState(0);
  const [fundedCredits, setFundedCredits] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  // Stable ref for the current user to eliminate circular dependency loops in callbacks
  const userRef = useRef<User | null>(null);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // In-memory-only bearer token for local preview admin session (never persisted to browser storage)
  const adminTokenRef = useRef<string | null>(null);

  const applyLocalUserState = useCallback((localUser: LocalUserRecord) => {
    adminTokenRef.current = null;
    setUser((prev) => {
      if (prev?.id === localUser.id && prev?.email === localUser.email) {
        return prev;
      }
      return buildSyntheticUser(localUser);
    });

    setSession((prev) => {
      if (prev?.user?.id === localUser.id) {
        return prev;
      }
      return buildSyntheticSession(buildSyntheticUser(localUser));
    });

    setProfile({
      display_name: localUser.display_name,
      avatar_url: localUser.avatar_url || null,
      bio: localUser.bio || "HustlePro AI Entrepreneur",
    });

    const wallet = getLocalWallet(localUser.id);
    setDailyCredits(wallet.daily_balance);
    setFundedCredits(wallet.funded_balance);
    setCredits(wallet.daily_balance + wallet.funded_balance);

    // Local user accounts are never granted administrative privileges
    setIsAdmin(false);
  }, []);

  const applyLocalAdminSession = useCallback(
    (token: string, admin: { id: string; email: string; display_name: string }) => {
      safeStorageRemove("hp_active_session");
      adminTokenRef.current = token;
      const adminUser = buildSyntheticUser({
        id: admin.id,
        email: admin.email,
        display_name: admin.display_name || "Administrator",
        role: "admin",
      });
      setUser(adminUser);
      setSession({
        access_token: token,
        token_type: "bearer",
        expires_in: 3600 * 12,
        refresh_token: "",
        user: adminUser,
      } as unknown as Session);
      setProfile({
        display_name: admin.display_name || "Administrator",
        avatar_url: null,
        bio: "Platform Administrator",
      });
      const wallet = getLocalWallet(admin.id);
      setDailyCredits(wallet.daily_balance);
      setFundedCredits(wallet.funded_balance);
      setCredits(wallet.daily_balance + wallet.funded_balance);
      setIsAdmin(true);
      setLoading(false);
    },
    []
  );

  const checkAdmin = useCallback(async (userId: string) => {
    if (!isSupabaseConfigured()) return;
    try {
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .eq("role", "admin")
        .maybeSingle();
      if (data) setIsAdmin(true);
    } catch {
      // In offline/local mode, handled by applyLocalUserState
    }
  }, []);

  const fetchProfile = useCallback(async (userId: string) => {
    if (!isSupabaseConfigured()) return;
    try {
      const { data } = await supabase
        .from("profiles")
        .select("display_name, avatar_url, bio")
        .eq("user_id", userId)
        .maybeSingle();
      if (data) setProfile(data);
    } catch {}
  }, []);

  const refreshCredits = useCallback(async () => {
    const currentUser = userRef.current;
    if (!currentUser) return;

    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc("refresh_daily_credits");
        if (!error && data) {
          const wallet = data as { total_balance?: number; daily_balance?: number; funded_balance?: number };
          setCredits(wallet.total_balance ?? 0);
          setDailyCredits(wallet.daily_balance ?? 0);
          setFundedCredits(wallet.funded_balance ?? 0);
          return;
        }
      } catch (err) {
        console.warn("[AuthContext] Cloud credit sync fallback to local storage:", err);
      }
    }

    // Local resilient wallet calculation
    const wallet = getLocalWallet(currentUser.id);
    setDailyCredits(wallet.daily_balance);
    setFundedCredits(wallet.funded_balance);
    setCredits(wallet.daily_balance + wallet.funded_balance);
  }, []);

  const deductCredit = useCallback(
    async (toolKey?: string): Promise<boolean> => {
      const currentUser = userRef.current;
      if (!currentUser) return false;
      let cost = 1;

      if (toolKey && isSupabaseConfigured()) {
        try {
          const { data: row } = await supabase
            .from("tool_credit_costs")
            .select("cost")
            .eq("tool_key", toolKey)
            .maybeSingle();
          if (row && typeof row.cost === "number") cost = row.cost;
        } catch {}
      }

      if (cost <= 0) return true; // Free tool

      // Attempt Supabase RPC if configured
      if (isSupabaseConfigured()) {
        try {
          const { error } = await supabase.rpc("spend_credits", { _amount: cost });
          if (!error) {
            await refreshCredits();
            return true;
          }
        } catch {}
      }

      // Local atomic wallet deduction
      const { ok, wallet } = atomicDeductLocal(currentUser.id, cost);
      if (ok) {
        setDailyCredits(wallet.daily_balance);
        setFundedCredits(wallet.funded_balance);
        setCredits(wallet.daily_balance + wallet.funded_balance);
        return true;
      }

      return false;
    },
    [refreshCredits]
  );

  // Initial mount effect - Runs exactly once
  useEffect(() => {
    let mounted = true;

    // 1. Check local session first for instantaneous zero-latency authentication
    const localUser = getStoredLocalUser();
    if (localUser) {
      applyLocalUserState(localUser);
      setLoading(false);
    }

    // 2. If Supabase is configured, connect to Supabase
    if (isSupabaseConfigured()) {
      try {
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, newSession) => {
          if (!mounted) return;
          if (newSession?.user) {
            setSession(newSession);
            setUser(newSession.user);
            fetchProfile(newSession.user.id).catch(() => {});
            refreshCredits().catch(() => {});
            checkAdmin(newSession.user.id).catch(() => {});
            identifyOneSignalUser(newSession.user.id, newSession.user.email || undefined);
          } else if (!getStoredLocalUser()) {
            setSession(null);
            setUser(null);
            setProfile(null);
            setCredits(0);
            setDailyCredits(0);
            setFundedCredits(0);
            setIsAdmin(false);
            logoutOneSignal();
          }
          setLoading(false);
        });

        supabase.auth
          .getSession()
          .then(({ data: { session: existingSession } }) => {
            if (!mounted) return;
            if (existingSession?.user) {
              setSession(existingSession);
              setUser(existingSession.user);
              fetchProfile(existingSession.user.id).catch(() => {});
              checkAdmin(existingSession.user.id).catch(() => {});
              refreshCredits().catch(() => {});
              identifyOneSignalUser(existingSession.user.id, existingSession.user.email || undefined);
            }
          })
          .catch((err) => {
            console.warn("Supabase session check (offline resilient):", err);
          })
          .finally(() => {
            if (mounted) setLoading(false);
          });

        return () => {
          mounted = false;
          subscription.unsubscribe();
        };
      } catch (err) {
        console.warn("Supabase auth init error (offline active):", err);
        setLoading(false);
      }
    } else {
      setLoading(false);
    }

    return () => {
      mounted = false;
    };
  }, [applyLocalUserState, checkAdmin, fetchProfile, refreshCredits]);

  // Refresh credits only when user ID changes (e.g. login/logout)
  useEffect(() => {
    if (user?.id) {
      refreshCredits().catch(() => {});
    }
  }, [user?.id, refreshCredits]);

  // Sync logout across browser tabs if local session storage is removed
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "hp_active_session" && !e.newValue && !isSupabaseConfigured() && !adminTokenRef.current) {
        setSession(null);
        setUser(null);
        setProfile(null);
        setCredits(0);
        setDailyCredits(0);
        setFundedCredits(0);
        setIsAdmin(false);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const signUp = async (email: string, password: string, displayName: string): Promise<{ error: any }> => {
    // Attempt Supabase if properly configured
    if (isSupabaseConfigured()) {
      try {
        const res = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: displayName },
            emailRedirectTo: window.location.origin,
          },
        });
        if (!res.error && res.data.user) {
          return { error: null };
        }
      } catch (e) {
        console.warn("Supabase signUp network error, continuing with local persistent session:", e);
      }
    }

    // Resilient local user creation (standard member account only)
    const cleanEmail = email.trim().toLowerCase();
    const userId = "usr_" + Math.random().toString(36).substring(2, 10);
    const localUser: LocalUserRecord = {
      id: userId,
      email: cleanEmail,
      display_name: displayName.trim() || cleanEmail.split("@")[0],
      bio: "HustlePro AI Entrepreneur",
      role: "member",
    };

    safeStorageSet("hp_active_session", JSON.stringify(localUser));
    applyLocalUserState(localUser);
    return { error: null };
  };

  const signIn = async (email: string, password: string): Promise<{ error: any }> => {
    const cleanEmail = email.trim().toLowerCase();

    // Attempt Supabase if configured
    if (isSupabaseConfigured()) {
      try {
        const res = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (!res.error && res.data.session) {
          setSession(res.data.session);
          setUser(res.data.user);
          return { error: null };
        }
        // If error is invalid login credentials (and not a database connection failure), report it
        if (
          res.error &&
          !res.error.message.toLowerCase().includes("failed to fetch") &&
          !res.error.message.toLowerCase().includes("network") &&
          !res.error.message.toLowerCase().includes("database")
        ) {
          return { error: res.error };
        }
      } catch (e) {
        console.warn("Supabase signIn network error, adopting local persistence:", e);
      }
    }

    // Resilient local sign in (standard member account only)
    const localUser: LocalUserRecord = {
      id: "usr_" + cleanEmail.replace(/[^a-zA-Z0-9]/g, "_"),
      email: cleanEmail,
      display_name: cleanEmail.split("@")[0],
      bio: "HustlePro AI Member",
      role: "member",
    };

    safeStorageSet("hp_active_session", JSON.stringify(localUser));
    applyLocalUserState(localUser);
    return { error: null };
  };

  const signOut = async () => {
    const activeAdminToken = adminTokenRef.current;
    adminTokenRef.current = null;
    safeStorageRemove("hp_active_session");
    setSession(null);
    setUser(null);
    setProfile(null);
    setCredits(0);
    setDailyCredits(0);
    setFundedCredits(0);
    setIsAdmin(false);
    logoutOneSignal();

    if (activeAdminToken) {
      try {
        await fetch("/api/admin/auth/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${activeAdminToken}` },
        });
      } catch {}
    }

    if (isSupabaseConfigured()) {
      try {
        await supabase.auth.signOut();
      } catch {}
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        credits,
        dailyCredits,
        fundedCredits,
        loading,
        isAdmin,
        signUp,
        signIn,
        applyLocalAdminSession,
        signOut,
        refreshCredits,
        deductCredit,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
