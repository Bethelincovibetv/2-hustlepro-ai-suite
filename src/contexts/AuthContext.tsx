import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { identifyOneSignalUser, logoutOneSignal } from "@/lib/onesignal";

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: { display_name: string | null; avatar_url: string | null; bio: string | null } | null;
  credits: number;
  dailyCredits: number;
  fundedCredits: number;
  loading: boolean;
  isAdmin: boolean;
  signUp: (email: string, password: string, displayName: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  refreshCredits: () => Promise<void>;
  deductCredit: (toolKey?: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AuthContextType["profile"]>(null);
  const [credits, setCredits] = useState(0);
  const [dailyCredits, setDailyCredits] = useState(0);
  const [fundedCredits, setFundedCredits] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  const checkAdmin = async (userId: string) => {
    const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").single();
    setIsAdmin(!!data);
  };

  const fetchProfile = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("display_name, avatar_url, bio")
      .eq("user_id", userId)
      .single();
    if (data) setProfile(data);
  };

  const refreshCredits = async () => {
    if (!user) return;
    const { data, error } = await supabase.rpc("refresh_daily_credits");
    if (error || !data) return;
    const wallet = data as { total_balance?: number; daily_balance?: number; funded_balance?: number };
    setCredits(wallet.total_balance ?? 0);
    setDailyCredits(wallet.daily_balance ?? 0);
    setFundedCredits(wallet.funded_balance ?? 0);
  };

  const deductCredit = async (toolKey?: string): Promise<boolean> => {
    if (!user) return false;
    let cost = 1;
    if (toolKey) {
      const { data: row } = await supabase
        .from("tool_credit_costs")
        .select("cost")
        .eq("tool_key", toolKey)
        .maybeSingle();
      if (row && typeof row.cost === "number") cost = row.cost;
    }
    if (cost <= 0) return true; // free tool
    if (credits < cost) return false;
    const { error } = await supabase.rpc("spend_credits", { _amount: cost });
    if (!error) {
      await refreshCredits();
      return true;
    }
    return false;
  };

  useEffect(() => {
    let mounted = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        setTimeout(() => {
          if (!mounted) return;
          fetchProfile(session.user.id).catch(console.error);
          refreshCredits().catch(console.error);
          checkAdmin(session.user.id).catch(console.error);
          identifyOneSignalUser(session.user.id, session.user.email || undefined);
        }, 0);
      } else {
        setProfile(null);
        setCredits(0);
        setDailyCredits(0);
        setFundedCredits(0);
        setIsAdmin(false);
        logoutOneSignal();
      }
      setLoading(false);
    });

    supabase.auth.getSession()
      .then(({ data: { session } }) => {
        if (!mounted) return;
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          fetchProfile(session.user.id).catch(console.error);
          checkAdmin(session.user.id).catch(console.error);
          identifyOneSignalUser(session.user.id, session.user.email || undefined);
        }
      })
      .catch((err) => {
        console.warn("Failed to retrieve initial auth session:", err);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    // Safety timeout: Never stay frozen indefinitely on a blank loading screen
    const safetyTimeout = setTimeout(() => {
      if (mounted) setLoading(false);
    }, 1200);

    return () => {
      mounted = false;
      clearTimeout(safetyTimeout);
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (user) refreshCredits();
  }, [user]);

  const signUp = async (email: string, password: string, displayName: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName }, emailRedirectTo: window.location.origin },
    });
    return { error };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ session, user, profile, credits, dailyCredits, fundedCredits, loading, isAdmin, signUp, signIn, signOut, refreshCredits, deductCredit }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
