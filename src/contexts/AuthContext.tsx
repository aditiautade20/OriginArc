import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { User } from '@supabase/supabase-js';
import type {
  AuthState,
  SignInCredentials,
  SignUpCredentials,
  UserProfile,
} from '@/types';
import {
  authService,
  getSupabaseClient,
  isSupabaseConfigured,
  type ProfileUpdatePayload,
} from '@/services';
import { mapAuthErrorToFriendlyMessage } from '@/utils';
import { AuthContext, type AuthContextValue } from './authContextStore';

const initialState: AuthState = {
  session: null,
  user: null,
  profile: null,
  brand: null,
  hasPendingBrandApplication: false,
  sessionExpired: false,
  isLoading: true,
  isConfigured: isSupabaseConfigured(),
  error: null,
};

function buildFallbackCustomerProfile(user: User): UserProfile {
  const metadata = (user.user_metadata ?? {}) as {
    full_name?: string;
    phone?: string;
  };
  return {
    id: user.id,
    email: user.email ?? '',
    fullName: metadata.full_name ?? null,
    phone: metadata.phone ?? null,
    role: 'customer',
    avatarUrl: null,
    createdAt: user.created_at,
    updatedAt: user.updated_at ?? user.created_at,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(initialState);
  const hadSessionRef = useRef(false);
  const intentionalSignOutRef = useRef(false);

  const loadUserDetails = useCallback(async (user: User) => {
    const dbProfile = await authService.fetchProfile(user.id);
    const profile = dbProfile ?? buildFallbackCustomerProfile(user);

    const [brand, hasPendingBrandApplication] = await Promise.all([
      profile.role === 'brand' ? authService.fetchOwnedBrand(user.id) : Promise.resolve(null),
      profile.role === 'customer'
        ? authService.hasPendingBrandApplication(user.id)
        : Promise.resolve(false),
    ]);

    return { profile, brand, hasPendingBrandApplication };
  }, []);

  const refreshProfile = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) {
      setState({
        ...initialState,
        isConfigured: false,
        isLoading: false,
      });
      return;
    }

    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const session = await authService.getSession();
      if (!session?.user) {
        hadSessionRef.current = false;
        setState({
          ...initialState,
          isConfigured: true,
          isLoading: false,
        });
        return;
      }

      hadSessionRef.current = true;
      const details = await loadUserDetails(session.user);
      setState({
        session,
        user: session.user,
        ...details,
        sessionExpired: false,
        isLoading: false,
        isConfigured: true,
        error: null,
      });
    } catch (err) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: mapAuthErrorToFriendlyMessage(err),
      }));
    }
  }, [loadUserDetails]);

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) {
      setState({
        ...initialState,
        isConfigured: false,
        isLoading: false,
      });
      return;
    }

    let isMounted = true;
    void refreshProfile();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;

      if (!session?.user) {
        const expired =
          event === 'SIGNED_OUT' && hadSessionRef.current && !intentionalSignOutRef.current;
        hadSessionRef.current = false;
        intentionalSignOutRef.current = false;
        setState({
          ...initialState,
          isConfigured: true,
          isLoading: false,
          sessionExpired: expired,
        });
        return;
      }

      hadSessionRef.current = true;
      intentionalSignOutRef.current = false;

      void loadUserDetails(session.user)
        .then((details) => {
          if (!isMounted) return;
          setState({
            session,
            user: session.user,
            ...details,
            sessionExpired: false,
            isLoading: false,
            isConfigured: true,
            error: null,
          });
        })
        .catch((err: unknown) => {
          if (!isMounted) return;
          setState({
            session,
            user: session.user,
            profile: buildFallbackCustomerProfile(session.user),
            brand: null,
            hasPendingBrandApplication: false,
            sessionExpired: false,
            isLoading: false,
            isConfigured: true,
            error: mapAuthErrorToFriendlyMessage(err),
          });
        });
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [loadUserDetails, refreshProfile]);

  const signIn = useCallback(async (credentials: SignInCredentials) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null, sessionExpired: false }));
    try {
      await authService.signInWithPassword(credentials);
    } catch (err) {
      const friendly = mapAuthErrorToFriendlyMessage(err);
      setState((prev) => ({ ...prev, isLoading: false, error: friendly }));
      throw new Error(friendly);
    }
  }, []);

  const signUp = useCallback(async (credentials: SignUpCredentials) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const data = await authService.signUpCustomer(credentials);
      if (!data.session) {
        setState((prev) => ({ ...prev, isLoading: false }));
      }
      return {
        needsEmailVerification: !data.session,
      };
    } catch (err) {
      const friendly = mapAuthErrorToFriendlyMessage(err);
      setState((prev) => ({ ...prev, isLoading: false, error: friendly }));
      throw new Error(friendly);
    }
  }, []);

  const signOut = useCallback(async () => {
    intentionalSignOutRef.current = true;
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      await authService.signOut();
    } catch (err) {
      intentionalSignOutRef.current = false;
      const friendly = mapAuthErrorToFriendlyMessage(err);
      setState((prev) => ({ ...prev, isLoading: false, error: friendly }));
      throw new Error(friendly);
    }
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    try {
      await authService.requestPasswordReset(email);
    } catch (err) {
      throw new Error(mapAuthErrorToFriendlyMessage(err));
    }
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    try {
      await authService.updatePassword(newPassword);
    } catch (err) {
      throw new Error(mapAuthErrorToFriendlyMessage(err));
    }
  }, []);

  const updateProfile = useCallback(
    async (payload: ProfileUpdatePayload) => {
      if (!state.user) {
        throw new Error('Your session has expired. Please sign in again.');
      }
      try {
        const updated = await authService.updateCustomerProfile(state.user.id, payload);
        setState((prev) => ({
          ...prev,
          profile: updated,
        }));
      } catch (err) {
        throw new Error(mapAuthErrorToFriendlyMessage(err));
      }
    },
    [state.user],
  );

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
      updateProfile,
      refreshProfile,
      clearError,
    }),
    [
      state,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
      updateProfile,
      refreshProfile,
      clearError,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
