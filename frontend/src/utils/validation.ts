export interface LoginFormErrors {
  email?: string;
  password?: string;
}

export interface SignupFormErrors extends LoginFormErrors {
  name?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
const MAX_EMAIL_LENGTH = 254;
const MAX_PASSWORD_BYTES = 72;

const getUtf8ByteLength = (value: string): number => {
  return new TextEncoder().encode(value).length;
};

export const validateEmail = (email: string): string | undefined => {
  const trimmed = email.trim();
  if (!trimmed) {
    return "Email is required";
  }
  if (trimmed.length > MAX_EMAIL_LENGTH || !EMAIL_REGEX.test(trimmed)) {
    return "Please enter a valid email address";
  }
  return undefined;
};

export const validatePassword = (password: string): string | undefined => {
  if (!password) {
    return "Password is required";
  }
  if (password.length < 6) {
    return "Password must be at least 6 characters";
  }
  if (getUtf8ByteLength(password) > MAX_PASSWORD_BYTES) {
    return "Password cannot exceed 72 bytes";
  }
  return undefined;
};

export const validateLoginForm = (
  email: string,
  password: string
): LoginFormErrors => {
  const errors: LoginFormErrors = {};
  const emailError = validateEmail(email);
  if (emailError) {
    errors.email = emailError;
  }
  if (!password) {
    errors.password = "Password is required";
  }
  return errors;
};

export const validateSignupForm = (
  name: string,
  email: string,
  password: string
): SignupFormErrors => {
  const errors: SignupFormErrors = {};
  const trimmedName = name.trim();

  if (!trimmedName) {
    errors.name = "Name is required";
  } else if (trimmedName.length < 2 || trimmedName.length > 50) {
    errors.name = "Name must be between 2 and 50 characters";
  }

  const emailError = validateEmail(email);
  if (emailError) {
    errors.email = emailError;
  }

  const passwordError = validatePassword(password);
  if (passwordError) {
    errors.password = passwordError;
  }

  return errors;
};
