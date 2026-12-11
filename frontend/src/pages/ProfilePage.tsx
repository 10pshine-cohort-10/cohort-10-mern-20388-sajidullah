import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FormInput } from "../components/FormInput";
import { ApiError } from "../services/apiClient";
import { AuthUser, getMe, logout, updatePassword } from "../services/authService";
import { clearAuthSession, getStoredUser } from "../utils/authStorage";
import { formatNoteDate } from "../utils/noteHelpers";
import {
  PasswordUpdateErrors,
  validatePasswordUpdateForm,
} from "../utils/validation";

export const ProfilePage = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<AuthUser | null>(() => getStoredUser());
  const [isLoadingProfile, setIsLoadingProfile] = useState<boolean>(true);
  const [profileError, setProfileError] = useState<string>("");
  const [refreshTick, setRefreshTick] = useState<number>(0);

  const [currentPassword, setCurrentPassword] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [fieldErrors, setFieldErrors] = useState<PasswordUpdateErrors>({});
  const [serverError, setServerError] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");
  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async (): Promise<void> => {
      setIsLoadingProfile(true);
      setProfileError("");

      try {
        const user = await getMe();
        if (isMounted) {
          setProfile(user);
        }
      } catch (error: unknown) {
        if (!isMounted) return;
        if (error instanceof ApiError && error.statusCode === 401) {
          clearAuthSession();
          navigate("/login", {
            replace: true,
            state: {
              logoutError: "Your session has expired. Please sign in again.",
            },
          });
          return;
        }
        setProfileError(
          error instanceof Error
            ? error.message
            : "Unable to load profile details."
        );
      } finally {
        if (isMounted) {
          setIsLoadingProfile(false);
        }
      }
    };

    void loadProfile();

    return () => {
      isMounted = false;
    };
  }, [navigate, refreshTick]);

  const handleLogout = async (): Promise<void> => {
    setIsLoggingOut(true);

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.statusCode === 401) {
        navigate("/login", { replace: true });
        return;
      }

      const logoutError =
        err instanceof Error
          ? err.message
          : "Signed out locally, but the server logout request failed.";
      navigate("/login", { replace: true, state: { logoutError } });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleCurrentPasswordChange = (
    event: ChangeEvent<HTMLInputElement>
  ): void => {
    setCurrentPassword(event.target.value);
    setServerError("");
    setSuccessMessage("");
    if (fieldErrors.currentPassword) {
      setFieldErrors((prev) => ({ ...prev, currentPassword: undefined }));
    }
  };

  const handleNewPasswordChange = (
    event: ChangeEvent<HTMLInputElement>
  ): void => {
    setNewPassword(event.target.value);
    setServerError("");
    setSuccessMessage("");
    if (fieldErrors.newPassword) {
      setFieldErrors((prev) => ({ ...prev, newPassword: undefined }));
    }
  };

  const handleConfirmPasswordChange = (
    event: ChangeEvent<HTMLInputElement>
  ): void => {
    setConfirmPassword(event.target.value);
    setServerError("");
    setSuccessMessage("");
    if (fieldErrors.confirmPassword) {
      setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
    }
  };

  const handlePasswordSubmit = async (
    event: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();
    setServerError("");
    setSuccessMessage("");

    const errors = validatePasswordUpdateForm(
      currentPassword,
      newPassword,
      confirmPassword
    );
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsUpdating(true);

    try {
      const message = await updatePassword({
        currentPassword,
        newPassword,
      });
      setSuccessMessage(message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: unknown) {
      if (
        error instanceof ApiError &&
        error.statusCode === 401 &&
        error.message !== "Current password is incorrect"
      ) {
        clearAuthSession();
        navigate("/login", {
          replace: true,
          state: {
            logoutError: "Your session has expired. Please sign in again.",
          },
        });
        return;
      }

      setServerError(
        error instanceof Error
          ? error.message
          : "Unable to update password. Please try again."
      );
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="dashboard-shell">
      <header className="dashboard-header">
        <div className="dashboard-brand">
          <span className="auth-brand-dot" aria-hidden="true" />
          <h1>Notes Workspace</h1>
        </div>
        <div className="dashboard-user-bar">
          <Link className="header-nav-link" to="/">
            Back to Notes
          </Link>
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
        <section className="dashboard-toolbar">
          <div>
            <h2 className="dashboard-heading">User Profile</h2>
            <p className="dashboard-subheading">
              Manage your account details and security settings
            </p>
          </div>
        </section>

        <div className="profile-layout">
          <section className="profile-card" aria-labelledby="profile-details-heading">
            <h3 id="profile-details-heading" className="profile-card-title">
              Account Details
            </h3>

            {isLoadingProfile && (
              <p className="profile-muted">Loading profile details...</p>
            )}

            {!isLoadingProfile && profileError && (
              <div className="alert-banner" role="alert">
                <p>{profileError}</p>
                <button
                  type="button"
                  className="btn-secondary profile-retry-btn"
                  onClick={() => setRefreshTick((prev) => prev + 1)}
                >
                  Retry
                </button>
              </div>
            )}

            {profile && (
              <dl className="profile-details-list">
                <div className="profile-detail-item">
                  <dt>Full Name</dt>
                  <dd>{profile.name}</dd>
                </div>
                <div className="profile-detail-item">
                  <dt>Email Address</dt>
                  <dd>{profile.email}</dd>
                </div>
                {profile.createdAt && (
                  <div className="profile-detail-item">
                    <dt>Member Since</dt>
                    <dd>{formatNoteDate(profile.createdAt)}</dd>
                  </div>
                )}
              </dl>
            )}

            <div className="profile-logout-row">
              <button
                type="button"
                className="btn-secondary"
                onClick={handleLogout}
                disabled={isLoggingOut}
              >
                {isLoggingOut ? "Signing out..." : "Sign Out of Account"}
              </button>
            </div>
          </section>

          <section className="profile-card" aria-labelledby="profile-password-heading">
            <h3 id="profile-password-heading" className="profile-card-title">
              Update Password
            </h3>

            {serverError && (
              <div className="alert-banner" role="alert">
                {serverError}
              </div>
            )}

            {successMessage && (
              <div className="success-banner" role="status">
                {successMessage}
              </div>
            )}

            <form className="auth-form" onSubmit={handlePasswordSubmit} noValidate>
              <FormInput
                id="profile-current-password"
                label="Current password"
                type="password"
                value={currentPassword}
                onChange={handleCurrentPasswordChange}
                placeholder="Enter current password"
                error={fieldErrors.currentPassword}
                disabled={isUpdating}
                autoComplete="current-password"
                required
              />

              <FormInput
                id="profile-new-password"
                label="New password"
                type="password"
                value={newPassword}
                onChange={handleNewPasswordChange}
                placeholder="At least 6 characters"
                error={fieldErrors.newPassword}
                disabled={isUpdating}
                autoComplete="new-password"
                required
              />

              <FormInput
                id="profile-confirm-password"
                label="Confirm new password"
                type="password"
                value={confirmPassword}
                onChange={handleConfirmPasswordChange}
                placeholder="Re-enter new password"
                error={fieldErrors.confirmPassword}
                disabled={isUpdating}
                autoComplete="new-password"
                required
              />

              <button
                type="submit"
                className="btn-primary"
                disabled={isUpdating}
              >
                {isUpdating ? "Updating password..." : "Update Password"}
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
};
