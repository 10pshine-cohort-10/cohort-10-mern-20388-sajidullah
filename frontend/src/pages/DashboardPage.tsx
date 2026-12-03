import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ApiError } from "../services/apiClient";
import { logout } from "../services/authService";
import { getStoredUser } from "../utils/authStorage";

export const DashboardPage = () => {
  const navigate = useNavigate();
  const user = getStoredUser();
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const handleLogout = async (): Promise<void> => {
    setIsLoggingOut(true);
    setError("");

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.statusCode === 401) {
        navigate("/login", { replace: true });
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to log out");
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="dashboard-shell">
      <header className="dashboard-header">
        <h1>Notes Workspace</h1>
        <div className="dashboard-user-bar">
          {user && <span className="dashboard-user-email">{user.email}</span>}
          <button
            type="button"
            className="btn-secondary"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? "Signing out..." : "Logout"}
          </button>
        </div>
      </header>

      <main className="dashboard-content">
        <section className="dashboard-card">
          {error && (
            <div className="alert-banner" role="alert">
              {error}
            </div>
          )}
          <h2>Hello, {user?.name || "User"}</h2>
          <p>
            Your authenticated session is active. The rich-text notes dashboard
            will be integrated here next.
          </p>
        </section>
      </main>
    </div>
  );
};
