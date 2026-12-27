export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value: string): string | undefined {
  if (!value.trim()) return 'Email is required.';
  if (!emailPattern.test(value.trim())) return 'Enter a valid email address.';
  return undefined;
}

export function validateRequiredPassword(value: string): string | undefined {
  if (!value) return 'Password is required.';
  return undefined;
}

export function validateNewPassword(value: string): string | undefined {
  if (!value) return 'Password is required.';
  if (value.length < 8) return 'Password must be at least 8 characters.';
  return undefined;
}

export function validatePasswordMatch(password: string, confirmation: string): string | undefined {
  if (!confirmation) return 'Please confirm your password.';
  if (password !== confirmation) return 'Passwords do not match.';
  return undefined;
}
