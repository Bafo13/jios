// ============================================================
// JIOS — Auth Context
// Provides: session, user, role, permissions[], hasP(), signOut()
//
// JWT payload structure (from spec Section 4):
//   { sub, org_id, branch_id, role, permissions: ["P01","P02",...], exp }
//
// Permission updates: push signal triggers token refresh ≤60s
// Director role bypasses all permission checks (no flag array needed)
// ============================================================

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { UserRole, PermissionFlag } from '../constants/theme';
import { UserRoles } from '../constants/theme';

// ── Types ────────────────────────────────────────────────────

export interface JiosUser {
  id: string;
  org_id: string;
  branch_id: string | null;
  first_name: string;
  last_name: string;
  phone: string;
  role: UserRole;
  profile_photo_url: string | null;
  device_id: string | null;
}

interface AuthContextValue {
  // State
  session: Session | null;
  user: JiosUser | null;
  supabaseUser: User | null;
  role: UserRole | null;
  permissions: PermissionFlag[];
  isLoading: boolean;
  isAuthenticated: boolean;

  // Permission check — Director bypasses all checks (always true)
  hasP: (flag: PermissionFlag) => boolean;

  // Actions
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

// ── Context ──────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null);

// ── Helper: extract JIOS JWT claims ─────────────────────────

function extractJiosClaims(session: Session | null): {
  role: UserRole | null;
  permissions: PermissionFlag[];
  org_id: string | null;
  branch_id: string | null;
} {
  if (!session?.access_token) {
    return { role: null, permissions: [], org_id: null, branch_id: null };
  }

  try {
    // JWT payload is base64url-encoded middle segment
    const [, payloadB64] = session.access_token.split('.');
    const payload = JSON.parse(atob(payloadB64.replace(/-/g, '+').replace(/_/g, '/')));

    return {
      role: payload.app_metadata?.role ?? payload.role ?? null,
      permissions: Array.isArray(payload.app_metadata?.permissions) ? payload.app_metadata.permissions : (Array.isArray(payload.permissions) ? payload.permissions : []),
      org_id: payload.app_metadata?.org_id ?? payload.org_id ?? null,
      branch_id: payload.app_metadata?.branch_id ?? payload.branch_id ?? null,
    };
  } catch {
    return { role: null, permissions: [], org_id: null, branch_id: null };
  }
}

// ── Provider ─────────────────────────────────────────────────

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<JiosUser | null>(null);
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Track consecutive biometric failures — stored on context for fallback logic
  const biometricFailures = useRef(0);

  // Fetch JIOS user profile from DB
  const fetchUserProfile = useCallback(async (supabaseUserId: string) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', supabaseUserId)
        .single();

      if (error) throw error;
      if (data) setUser(data as JiosUser);
    } catch (err) {
      console.error('[AuthContext] fetchUserProfile error:', err);
    }
  }, []);

  // Initialise session on mount
  useEffect(() => {
    let mounted = true;

    const init = async () => {
      const { data: { session: initialSession } } = await supabase.auth.getSession();

      if (!mounted) return;

      setSession(initialSession);
      setSupabaseUser(initialSession?.user ?? null);

      if (initialSession?.user) {
        await fetchUserProfile(initialSession.user.id);
      }

      setIsLoading(false);
    };

    init();

    // Subscribe to auth state changes (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, newSession) => {
        if (!mounted) return;

        setSession(newSession);
        setSupabaseUser(newSession?.user ?? null);

        if (newSession?.user) {
          await fetchUserProfile(newSession.user.id);
        } else {
          setUser(null);
        }

        setIsLoading(false);
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchUserProfile]);

  // Derive role and permissions from the current session JWT (fallback to DB profile role)
  const { role: jwtRole, permissions } = useMemo(
    () => extractJiosClaims(session),
    [session]
  );
  const role = jwtRole ?? user?.role ?? null;

  // hasP — Director always returns true (bypasses all flag checks per spec)
  const hasP = useCallback(
    (flag: PermissionFlag): boolean => {
      if (role === UserRoles.DIRECTOR) return true;
      return permissions.includes(flag);
    },
    [role, permissions]
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
  }, []);

  const refreshSession = useCallback(async () => {
    const { data } = await supabase.auth.refreshSession();
    if (data.session) {
      setSession(data.session);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      supabaseUser,
      role,
      permissions,
      isLoading,
      isAuthenticated: !!session && !!user,
      hasP,
      signOut,
      refreshSession,
    }),
    [session, user, supabaseUser, role, permissions, isLoading, hasP, signOut, refreshSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ── Hook ─────────────────────────────────────────────────────

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
