import { ReactNode, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { ApiError } from "../services/apiClient";
import { getMe } from "../services/authService";
import {
  clearAuthSession,
  getStoredToken,
  updateStoredUser,
} from "../utils/authStorage";

export interface ProtectedRouteProps {
  children: ReactNode;
}

type SessionStatus = "checking" | "authenticated" | "unauthenticated" | "error";

export const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const [status, setStatus] = useState<SessionStatus>(() =>
    getStoredToken() ? "checking" : "unauthenticated"
  );
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [retryCount, setRetryCount] = useState<number>(0);

  useEffect(() => {
    const capturedToken = getStoredToken();
    if (!capturedToken) {
      setStatus("unauthenticated");
      return;
    }

    let isMounted = true;
    setStatus("checking");
    setErrorMessage("");

    const verifySession = async (): Promise<void> => {
      try {
        const user = await getMe();
        const currentToken = getStoredToken();
        if (currentToken !== capturedToken) {
          if (isMounted) {
            setStatus(currentToken ? "authenticated" : "unauthenticated");
          }
          return;
        }

        try {
          updateStoredUser(user);
        } catch {
          // Token remains intact; ignore optional profile cache failure
        }

        if (isMounted) {
          setStatus("authenticated");
        }
      } catch (error: unknown) {
        const currentToken = getStoredToken();
        if (currentToken !== capturedToken) {
          if (isMounted) {
            setStatus(currentToken ? "authenticated" : "unauthenticated");
          }
          return;
        }

        const isAuthRejection =
          error instanceof ApiError &&
          (error.statusCode === 401 || error.statusCode === 403);

        if (isAuthRejection) {
          clearAuthSession();
          if (isMounted) {
            setStatus("unauthenticated");
          }
          return;
        }

        if (isMounted) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to verify your session. Please try again."
          );
          setStatus("error");
        }
      }
    };

    void verifySession();

    return () => {
      isMounted = false;
    };
  }, [retryCount]);

  const handleSignOut = (): void => {
    clearAuthSession();
    setStatus("unauthenticated");
  };

  if (status === "checking") {
    return <div className="loading-screen">Verifying your session...</div>;
  }

  if (status === "unauthenticated") {
    return <Navigate to="/login" replace />;
  }

  if (status === "error") {
    return (
      <main className="auth-wrapper">
        <section className="auth-card">
          <h1 className="auth-title">Connection issue</h1>
          <p className="auth-subtitle">
            We couldn&apos;t verify your session right now.
          </p>
          <div className="alert-banner" role="alert">
            {errorMessage}
          </div>
          <div className="auth-actions">
            <button
              type="button"
              className="btn-primary"
              onClick={() => setRetryCount((prev) => prev + 1)}
            >
              Retry
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleSignOut}
            >
              Sign out
            </button>
          </div>
        </section>
      </main>
    );
  }

  return <>{children}</>;
};
