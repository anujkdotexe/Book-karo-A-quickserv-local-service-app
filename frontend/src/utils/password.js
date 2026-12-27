// Mirrors PASSWORD_REGEX in the backend RegisterRequest: 8-64 chars, upper, lower, digit, non-alphanumeric
export const PASSWORD_HELP =
  'Must be 8-64 characters with uppercase, lowercase, number and special character';

export const getPasswordError = (password) => {
  if (!password) return 'Password is required';
  if (password.length < 8) return 'Password must be at least 8 characters';
  if (password.length > 64) return 'Password must be at most 64 characters';
  if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter';
  if (!/[a-z]/.test(password)) return 'Password must contain at least one lowercase letter';
  if (!/\d/.test(password)) return 'Password must contain at least one number';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password must contain at least one special character';
  return '';
};
