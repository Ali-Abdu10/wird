import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { appEnv } from "@/config/env";
import { deviceTimezoneFor } from "@/features/auth/timezone";
import { getProfile, logout as logoutService, updateProfile } from "@/services/supabase/auth";
import { getSupabaseClient } from "@/services/supabase/client";
import type { UserProfile } from "@/types/domain";

export type AuthStatus =
  | "loading"
  | "unauthenticated"
  | "authenticated"
  | "verification_pending"
  | "missing_profile"
  | "error"
  | "missing_config";

export type AuthContextValue = {
  status: AuthStatus;
  session: Session | null;
  profile: UserProfile | null;
  error: string | null;
  intendedRoute: string | null;
  setIntendedRoute: (route: string | null) => void;
  consumeIntendedRoute: () => string | null;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<{ error: string | null }>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const supabase = getSupabaseClient();
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<AuthStatus>(
    appEnv.isSupabaseConfigured ? "loading" : "missing_config",
  );
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [error, setError] = useState<string | null>(
    appEnv.isSupabaseConfigured ? null : "Supabase is not configured for this environment.",
  );
  const [intendedRoute, setIntendedRouteState] = useState<string | null>(null);

  // Monotonically increasing version counter to prevent stale async responses
  // (from getSession or slow getProfile calls) from overwriting newer auth state.
  const authVersionRef = useRef(0);
  const mountedRef = useRef(true);
  const intendedRouteRef = useRef<string | null>(null);

  const setIntendedRoute = useCallback((route: string | null) => {
    intendedRouteRef.current = route;
    setIntendedRouteState(route);
  }, []);

  const consumeIntendedRoute = useCallback(() => {
    const route = intendedRouteRef.current;
    intendedRouteRef.current = null;
    setIntendedRouteState(null);
    return route;
  }, []);

  const hydrateForSession = useCallback(async (nextSession: Session | null, version: number) => {
    if (!mountedRef.current || version !== authVersionRef.current) return;

    setSession(nextSession);

    if (!nextSession?.user) {
      setProfile(null);
      setStatus("unauthenticated");
      setError(null);
      return;
    }

    if (!nextSession.user.email_confirmed_at) {
      setProfile(null);
      setStatus("verification_pending");
      setError("Please verify your email before continuing.");
      return;
    }

    const result = await getProfile(nextSession.user.id);

    // Discard stale profile hydration if a newer auth event or unmount occurred
    if (!mountedRef.current || version !== authVersionRef.current) return;

    if (result.error || !result.data) {
      setProfile(null);
      setStatus("missing_profile");
      setError(result.error);
      return;
    }

    let nextProfile = result.data;
    const timezone = deviceTimezoneFor(nextSession.user.app_metadata?.provider, nextProfile);
    if (timezone) {
      // If saving fails the profile stays untouched, so the next sign-in tries again.
      const updated = await updateProfile(nextProfile.id, { ...nextProfile, timezone });
      if (!mountedRef.current || version !== authVersionRef.current) return;
      if (updated.data) nextProfile = updated.data;
    }

    setProfile(nextProfile);
    setStatus("authenticated");
    setError(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const version = ++authVersionRef.current;
    await hydrateForSession(session, version);
  }, [hydrateForSession, session]);

  useEffect(() => {
    mountedRef.current = true;
    if (!supabase) return;

    // Track whether onAuthStateChange has already delivered a newer event
    // so an in-flight getSession() cannot overwrite it.
    let authEventReceived = false;

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event: AuthChangeEvent, nextSession) => {
        authEventReceived = true;
        const version = ++authVersionRef.current;
        void hydrateForSession(nextSession, version);
      },
    );

    const initialVersion = ++authVersionRef.current;
    supabase.auth
      .getSession()
      .then(({ data, error: sessionError }) => {
        if (!mountedRef.current || authEventReceived || initialVersion !== authVersionRef.current) {
          return;
        }
        if (sessionError) {
          setSession(null);
          setProfile(null);
          setStatus("error");
          setError(sessionError.message);
          return;
        }
        void hydrateForSession(data.session, initialVersion);
      })
      .catch((err: unknown) => {
        if (!mountedRef.current || authEventReceived || initialVersion !== authVersionRef.current) {
          return;
        }
        setSession(null);
        setProfile(null);
        setStatus("error");
        setError(err instanceof Error ? err.message : "Failed to restore session.");
      });

    return () => {
      mountedRef.current = false;
      listener.subscription.unsubscribe();
    };
  }, [hydrateForSession, supabase]);

  const logout = useCallback(async () => {
    // Invalidate any in-flight session restoration or profile hydration immediately
    authVersionRef.current += 1;

    // Clear local React auth state immediately on intentional logout so the UI
    // never presents an authenticated state even if the remote signOut call fails.
    setSession(null);
    setProfile(null);
    setStatus("unauthenticated");
    setIntendedRoute(null);

    const result = await logoutService();
    if (result.error) {
      setError(result.error);
      return { error: result.error };
    }

    setError(null);
    return { error: null };
  }, [setIntendedRoute]);

  const value = useMemo(
    () => ({
      status,
      session,
      profile,
      error,
      intendedRoute,
      setIntendedRoute,
      consumeIntendedRoute,
      refreshProfile,
      logout,
    }),
    [
      consumeIntendedRoute,
      error,
      intendedRoute,
      logout,
      profile,
      refreshProfile,
      session,
      setIntendedRoute,
      status,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
