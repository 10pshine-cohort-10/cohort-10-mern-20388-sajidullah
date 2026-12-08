import { ChangeEvent, FormEvent, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { FormInput } from "../components/FormInput";
import { login } from "../services/authService";
import { getStoredToken } from "../utils/authStorage";
import { LoginFormErrors, validateLoginForm } from "../utils/validation";

const extractLogoutError = (state: unknown): string => {
  if (
    typeof state === "object" &&
    state !== null &&
    "logoutError" in state &&
    typeof state.logoutError === "string"
  ) {
    return state.logoutError;
  }
  return "";
};

export const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [fieldErrors, setFieldErrors] = useState<LoginFormErrors>({});
  const [serverError, setServerError] = useState<string>(() =>
    extractLogoutError(location.state)
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);

  if (getStoredToken()) {
    return <Navigate to="/" replace />;
  }

  const handleEmailChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setEmail(event.target.value);
    setServerError("");
    if (fieldErrors.email) {
      setFieldErrors((prev) => ({ ...prev, email: undefined }));
    }
  };

  const handlePasswordChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setPassword(event.target.value);
    setServerError("");
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setServerError("");

    const validationErrors = validateLoginForm(email, password);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setFieldErrors({});
    setIsLoading(true);

    try {
      await login({ email: email.trim(), password });
      navigate("/", { replace: true });
    } catch (error: unknown) {
      setServerError(
        error instanceof Error
          ? error.message
          : "Unable to sign in. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to access your private notes"
    >
      {serverError && (
        <div className="alert-banner" role="alert">
          {serverError}
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <FormInput
          id="login-email"
          label="Email address"
          type="email"
          value={email}
          onChange={handleEmailChange}
          placeholder="you@example.com"
          error={fieldErrors.email}
          disabled={isLoading}
          autoComplete="email"
          required
        />

        <FormInput
          id="login-password"
          label="Password"
          type="password"
          value={password}
          onChange={handlePasswordChange}
          placeholder="Enter your password"
          error={fieldErrors.password}
          disabled={isLoading}
          autoComplete="current-password"
          required
        />

        <button className="btn-primary" type="submit" disabled={isLoading}>
          {isLoading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <footer className="auth-footer">
        Don&apos;t have an account?{" "}
        <Link className="auth-link" to="/signup">
          Create one
        </Link>
      </footer>
    </AuthLayout>
  );
};
