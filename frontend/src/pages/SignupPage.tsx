import { ChangeEvent, FormEvent, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { FormInput } from "../components/FormInput";
import { ApiError } from "../services/apiClient";
import { signup } from "../services/authService";
import { getStoredToken } from "../utils/authStorage";
import { SignupFormErrors, validateSignupForm } from "../utils/validation";

export const SignupPage = () => {
  const navigate = useNavigate();
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [fieldErrors, setFieldErrors] = useState<SignupFormErrors>({});
  const [serverError, setServerError] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);

  if (getStoredToken()) {
    return <Navigate to="/" replace />;
  }

  const handleNameChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setName(event.target.value);
    if (fieldErrors.name) {
      setFieldErrors((prev) => ({ ...prev, name: undefined }));
    }
  };

  const handleEmailChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setEmail(event.target.value);
    if (fieldErrors.email) {
      setFieldErrors((prev) => ({ ...prev, email: undefined }));
    }
  };

  const handlePasswordChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setPassword(event.target.value);
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setServerError("");

    const validationErrors = validateSignupForm(name, email, password);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setFieldErrors({});
    setIsLoading(true);

    try {
      await signup({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      navigate("/", { replace: true });
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setServerError(error.message);
      } else {
        setServerError("Unable to create account. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create account"
      subtitle="Start organizing your notes securely"
    >
      {serverError && (
        <div className="alert-banner" role="alert">
          {serverError}
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <FormInput
          id="signup-name"
          label="Full name"
          type="text"
          value={name}
          onChange={handleNameChange}
          placeholder="Sajidullah Khan"
          error={fieldErrors.name}
          disabled={isLoading}
          autoComplete="name"
          required
        />

        <FormInput
          id="signup-email"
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
          id="signup-password"
          label="Password"
          type="password"
          value={password}
          onChange={handlePasswordChange}
          placeholder="At least 6 characters"
          error={fieldErrors.password}
          disabled={isLoading}
          autoComplete="new-password"
          required
        />

        <button className="btn-primary" type="submit" disabled={isLoading}>
          {isLoading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <footer className="auth-footer">
        Already have an account?{" "}
        <Link className="auth-link" to="/login">
          Sign in
        </Link>
      </footer>
    </AuthLayout>
  );
};
