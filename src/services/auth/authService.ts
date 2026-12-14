import type { Session } from '@supabase/supabase-js';
import type {
  BrandSummary,
  SignInCredentials,
  SignUpCredentials,
  UserProfile,
} from '@/types';
import { requireSupabaseClient } from '@/services/supabase/client';

export interface ProfileUpdatePayload {
  fullName: string;
  phone: string;
}

export const authService = {
  async getSession(): Promise<Session | null> {
    const client = requireSupabaseClient();
    const { data, error } = await client.auth.getSession();
    if (error) {
      throw error;
    }
    return data.session;
  },

  async signInWithPassword({ email, password }: SignInCredentials) {
    const client = requireSupabaseClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      throw error;
    }
    return data;
  },

  /**
   * Registers a new customer account via Supabase Auth.
   * Role is strictly enforced server-side as 'customer' by DB trigger & RLS.
   */
  async signUpCustomer({ fullName, email, phone, password }: SignUpCredentials) {
    const client = requireSupabaseClient();
    const trimmedEmail = email.trim();
    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();

    const { data, error } = await client.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: {
          full_name: trimmedName,
          phone: trimmedPhone,
        },
      },
    });

    if (error) {
      throw error;
    }

    // Supabase returns a user with empty identities if the email is already registered
    // when email confirmation is enabled (anti-enumeration response).
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error('User already registered');
    }

    // If an active session was issued immediately (email confirmation disabled),
    // ensure the customer profile row exists with strict role = 'customer'.
    if (data.session?.user) {
      await client
        .from('profiles')
        .upsert(
          {
            id: data.session.user.id,
            full_name: trimmedName,
            email: trimmedEmail,
            phone: trimmedPhone || null,
            role: 'customer',
          },
          { onConflict: 'id' },
        );
    }

    return data;
  },

  async requestPasswordReset(email: string) {
    const client = requireSupabaseClient();
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      throw error;
    }
  },

  async updatePassword(newPassword: string) {
    const client = requireSupabaseClient();
    const { error } = await client.auth.updateUser({
      password: newPassword,
    });
    if (error) {
      throw error;
    }
  },

  async signOut() {
    const client = requireSupabaseClient();
    const { error } = await client.auth.signOut();
    if (error) {
      throw error;
    }
  },

  async fetchProfile(userId: string): Promise<UserProfile | null> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('profiles')
      .select('id, email, full_name, phone, role, account_status, avatar_url, created_at, updated_at')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return {
      id: data.id,
      email: data.email,
      fullName: data.full_name,
      phone: data.phone ?? null,
      role: data.role,
      accountStatus: data.account_status ?? 'active',
      avatarUrl: data.avatar_url,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  },

  async updateCustomerProfile(
    userId: string,
    payload: ProfileUpdatePayload,
  ): Promise<UserProfile> {
    const client = requireSupabaseClient();
    const fullName = payload.fullName.trim();
    const phone = payload.phone.trim();

    const { data, error } = await client
      .from('profiles')
      .update({
        full_name: fullName,
        phone: phone || null,
      })
      .eq('id', userId)
      .select('id, email, full_name, phone, role, avatar_url, created_at, updated_at')
      .single();

    if (error) {
      throw error;
    }

    await client.auth.updateUser({
      data: {
        full_name: fullName,
        phone: phone || null,
      },
    });

    return {
      id: data.id,
      email: data.email,
      fullName: data.full_name,
      phone: data.phone ?? null,
      role: data.role,
      avatarUrl: data.avatar_url,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  },

  async fetchOwnedBrand(ownerId: string): Promise<BrandSummary | null> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('brands')
      .select('id, owner_id, name, slug, status, logo_url')
      .eq('owner_id', ownerId)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return {
      id: data.id,
      ownerId: data.owner_id,
      name: data.name,
      slug: data.slug,
      status: data.status,
      logoUrl: data.logo_url,
    };
  },

  /**
   * Checks whether the authenticated user has an unapproved brand application
   * so pending brand applicants are never incorrectly granted brand/customer access.
   */
  async hasPendingBrandApplication(userId: string): Promise<boolean> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('brand_applications')
      .select('id, status')
      .eq('applicant_user_id', userId)
      .in('status', ['Pending', 'Under Review', 'More Information Required'])
      .limit(1);

    if (error || !data) {
      return false;
    }

    return data.length > 0;
  },
};
