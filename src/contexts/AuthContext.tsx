import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { identifyOneSignalUser, logoutOneSignal } from "@/lib/onesignal";

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: { display_name: string | null; avatar_url: string | null; bio: string | null } | null;
  credits: number;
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
    // Check daily reset
    const today = new Date().toISOString().split("T")[0];
    const [{ data: wallet }, { data: setting }] = await Promise.all([
      supabase
      .from("credit_wallets")
      .select("*")
      .eq("user_id", user.id)
      .single(),
      supabase.from("platform_settings").select("value").eq("key", "daily_credit_amount").maybeSingle(),
    ]);
    const dailyAmount = Number((setting?.value as any)?.credits ?? 5);

    if (wallet) {
      if (wallet.last_daily_reset !== today) {
        // Reset daily credits
        await supabase
          .from("credit_wallets")
          .update({ balance: dailyAmount, last_daily_reset: today })
          .eq("user_id", user.id);
        setCredits(dailyAmount);
      } else {
        setCredits(wallet.balance);
      }
    }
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
    const newBalance = credits - cost;
    const { error } = await supabase
      .from("credit_wallets")
      .update({ balance: newBalance })
      .eq("user_id", user.id);
    if (!error) {
      setCredits(newBalance);
      return true;
    }
    return false;
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        setTimeout(() => {
          fetchProfile(session.user.id);
          refreshCredits();
          checkAdmin(session.user.id);
          identifyOneSignalUser(session.user.id, session.user.email || undefined);
        }, 0);
      } else {
        setProfile(null);
        setCredits(0);
        setIsAdmin(false);
        logoutOneSignal();
      }
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
        checkAdmin(session.user.id);
        identifyOneSignalUser(session.user.id, session.user.email || undefined);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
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
    <AuthContext.Provider value={{ session, user, profile, credits, loading, isAdmin, signUp, signIn, signOut, refreshCredits, deductCredit }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
