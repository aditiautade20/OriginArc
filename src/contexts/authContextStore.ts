import { createContext } from 'react';
import type {
  AuthState,
  SignInCredentials,
  SignUpCredentials,
} from '@/types';
import type { ProfileUpdatePayload } from '@/services';

export interface AuthContextValue extends AuthState {
  signIn: (credentials: SignInCredentials) => Promise<void>;
  signUp: (credentials: SignUpCredentials) => Promise<{ needsEmailVerification: boolean }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  updateProfile: (payload: ProfileUpdatePayload) => Promise<void>;
  refreshProfile: () => Promise<void>;
  clearError: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
