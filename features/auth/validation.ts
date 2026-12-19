export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 24;
export const PASSWORD_MIN_LENGTH = 8;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const usernamePattern = /^[a-zA-Z][a-zA-Z0-9_]{2,23}$/;

export function validateEmail(email: string) {
  return emailPattern.test(email.trim().toLowerCase());
}

export function validateUsername(username: string) {
  return usernamePattern.test(username.trim());
}

export function validatePassword(password: string) {
  return password.length >= PASSWORD_MIN_LENGTH && /[A-Za-z]/.test(password) && /\d/.test(password);
}

export function validateDisplayName(displayName: string) {
  const length = displayName.trim().length;
  return length >= 2 && length <= 80;
}

export function getRegistrationErrors(input: { email: string; password: string; confirmation: string; displayName: string; username: string }) {
  const errors: Record<string, string> = {};
  if (!validateDisplayName(input.displayName)) errors.displayName = "Use a display name between 2 and 80 characters.";
  if (!validateUsername(input.username)) errors.username = "Use 3–24 letters, numbers, or underscores; start with a letter.";
  if (!validateEmail(input.email)) errors.email = "Enter a valid email address.";
  if (!validatePassword(input.password)) errors.password = "Use at least 8 characters with a letter and a number.";
  if (input.password !== input.confirmation) errors.confirmation = "Passwords do not match.";
  return errors;
}
