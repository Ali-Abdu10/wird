import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { appEnv } from "@/config/env";
import { getProfile, logout as logoutService } from "@/services/supabase/auth";
import { getSupabaseClient } from "@/services/supabase/client";
import type { UserProfile } from "@/types/domain";

type AuthStatus = "loading" | "unauthenticated" | "authenticated" | "verification_pending" | "missing_profile" | "error" | "missing_config";
type AuthContextValue = { status: AuthStatus; session: Session | null; profile: UserProfile | null; error: string | null; refreshProfile: () => Promise<void>; logout: () => Promise<{ error: string | null }>; };
const AuthContext = createContext<AuthContextValue | null>(null);

async function hydrateProfile(session: Session | null, setState: (value: { status: AuthStatus; profile: UserProfile | null; error: string | null }) => void) {
  if (!session?.user) { setState({ status: "unauthenticated", profile: null, error: null }); return; }
  if (!session.user.email_confirmed_at) { setState({ status: "verification_pending", profile: null, error: "Please verify your email before continuing." }); return; }
  const result = await getProfile(session.user.id);
  if (result.error || !result.data) setState({ status: "missing_profile", profile: null, error: result.error });
  else setState({ status: "authenticated", profile: result.data, error: null });
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const supabase = getSupabaseClient();
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<AuthStatus>(appEnv.isSupabaseConfigured ? "loading" : "missing_config");
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [error, setError] = useState<string | null>(appEnv.isSupabaseConfigured ? null : "Supabase is not configured for this environment.");

  const setHydratedState = useCallback((value: { status: AuthStatus; profile: UserProfile | null; error: string | null }) => { setStatus(value.status); setProfile(value.profile); setError(value.error); }, []);
  const refreshProfile = useCallback(async () => { await hydrateProfile(session, setHydratedState); }, [session, setHydratedState]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => { if (!active) return; setSession(data.session); void hydrateProfile(data.session, setHydratedState); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, nextSession) => { setSession(nextSession); void hydrateProfile(nextSession, setHydratedState); });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, [setHydratedState, supabase]);

  const logout = useCallback(async () => { const result = await logoutService(); setSession(null); setProfile(null); setStatus("unauthenticated"); setError(result.error); return { error: result.error }; }, []);
  const value = useMemo(() => ({ status, session, profile, error, refreshProfile, logout }), [error, logout, profile, refreshProfile, session, status]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() { const context = useContext(AuthContext); if (!context) throw new Error("useAuth must be used within AuthProvider"); return context; }
