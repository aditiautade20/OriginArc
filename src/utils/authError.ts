/**
 * Translates Supabase Auth, network, and database errors into calm,
 * customer-friendly messages without exposing raw technical details.
 */
export function mapAuthErrorToFriendlyMessage(error: unknown): string {
  if (!error) {
    return 'Something went wrong. Please try again in a moment.';
  }

  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message: unknown }).message)
        : String(error);

  const normalized = rawMessage.toLowerCase();

  if (
    normalized.includes('supabase is not configured') ||
    normalized.includes('vite_supabase_url')
  ) {
    return 'Authentication is not yet connected. Configure your Supabase project credentials in .env.local to enable live sign up and login.';
  }

  if (
    normalized.includes('failed to fetch') ||
    normalized.includes('networkerror') ||
    normalized.includes('network request failed') ||
    normalized.includes('fetch')
  ) {
    return 'Unable to reach our authentication service right now. Please check your internet connection and try again.';
  }

  if (
    normalized.includes('idx_brand_applications_active_email') ||
    normalized.includes('brand_applications_active_email')
  ) {
    return 'An active or approved brand application already exists for this business email address. Check your application status instead.';
  }

  if (
    normalized.includes('user already registered') ||
    normalized.includes('already been registered') ||
    normalized.includes('user_already_exists') ||
    normalized.includes('duplicate key')
  ) {
    return 'An account or submission with this email address already exists. Please sign in or review your existing status.';
  }

  if (normalized.includes('forbidden') || normalized.includes('admin privileges')) {
    return 'Owner/admin permissions are required to perform this review action.';
  }

  if (
    normalized.includes('invalid login credentials') ||
    normalized.includes('invalid_credentials') ||
    normalized.includes('wrong password')
  ) {
    return 'The email address or password you entered is incorrect. Please check and try again.';
  }

  if (
    normalized.includes('email not confirmed') ||
    normalized.includes('email_not_confirmed')
  ) {
    return 'Please verify your email address using the confirmation link sent to your inbox before signing in.';
  }

  if (
    normalized.includes('weak password') ||
    normalized.includes('password should be at least') ||
    normalized.includes('weak_password')
  ) {
    return 'Please choose a stronger password (at least 8 characters with uppercase, lowercase, and a number).';
  }

  if (normalized.includes('invalid email') || normalized.includes('unable to validate email')) {
    return 'Please enter a valid email address in the format you@example.com.';
  }

  if (
    normalized.includes('rate limit') ||
    normalized.includes('over_request_rate_limit') ||
    normalized.includes('too many requests')
  ) {
    return 'Too many attempts in a short time. Please wait a minute before trying again.';
  }

  if (
    normalized.includes('refresh_token') ||
    normalized.includes('session_not_found') ||
    normalized.includes('jwt expired') ||
    normalized.includes('expired')
  ) {
    return 'Your session has expired. Please sign in again to continue.';
  }

  if (normalized.includes('same_password') || normalized.includes('different from the old password')) {
    return 'Your new password must be different from your current password.';
  }

  return 'We could not complete your request right now. Please verify your details and try again.';
}

export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (v: string) => v.length >= 8 },
  { id: 'upper', label: 'One uppercase letter', test: (v: string) => /[A-Z]/.test(v) },
  { id: 'lower', label: 'One lowercase letter', test: (v: string) => /[a-z]/.test(v) },
  { id: 'number', label: 'One number', test: (v: string) => /\d/.test(v) },
] as const;

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must include an uppercase letter, a lowercase letter, and a number.';
  }
  return null;
}

export function validateEmailAddress(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) {
    return 'Email address is required.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Enter an email address in the format you@example.com.';
  }
  return null;
}

export function validatePhoneNumber(phone: string): string | null {
  const digits = phone.replace(/[^\d]/g, '');
  if (!digits) {
    return 'Phone number is required.';
  }
  if (digits.length < 10 || digits.length > 15) {
    return 'Please enter a valid 10 to 15 digit phone number.';
  }
  return null;
}

export function validatePinCode(pinCode: string): string | null {
  const trimmed = pinCode.trim();
  if (!/^\d{6}$/.test(trimmed)) {
    return 'Please enter a valid 6-digit Indian PIN code.';
  }
  return null;
}
