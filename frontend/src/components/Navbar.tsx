import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../services/apiClient";
import { logout } from "../services/authService";
import { getStoredUser } from "../utils/authStorage";

const getInitials = (name?: string): string => {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getStoredUser();

  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleClickOutside = (event: MouseEvent): void => {
      if (
        menuContainerRef.current &&
        event.target instanceof Node &&
        !menuContainerRef.current.contains(event.target)
      ) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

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

  const isProfilePage = location.pathname === "/profile";

  return (
    <header className="dashboard-header">
      <div className="dashboard-header-inner">
        <Link className="dashboard-brand" to="/">
          <span className="auth-brand-dot" aria-hidden="true" />
          <h1>Notes Workspace</h1>
        </Link>

        <div className="profile-menu-container" ref={menuContainerRef}>
          <button
            ref={triggerRef}
            type="button"
            className="profile-trigger-btn"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            aria-haspopup="menu"
            aria-expanded={isMenuOpen}
            aria-label="Account menu"
          >
            <span className="profile-avatar" aria-hidden="true">
              {getInitials(user?.name)}
            </span>
            <span className="profile-trigger-chevron" aria-hidden="true">
              &#9662;
            </span>
          </button>

          {isMenuOpen && (
            <div className="profile-dropdown" role="menu">
              {user && (
                <div className="profile-dropdown-header">
                  <p className="profile-dropdown-name">{user.name}</p>
                  <p className="profile-dropdown-email">{user.email}</p>
                </div>
              )}

              <div className="profile-dropdown-divider" />

              {isProfilePage ? (
                <Link
                  to="/"
                  role="menuitem"
                  className="profile-dropdown-item"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Notes Workspace
                </Link>
              ) : (
                <Link
                  to="/profile"
                  role="menuitem"
                  className="profile-dropdown-item"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Profile
                </Link>
              )}

              <button
                type="button"
                role="menuitem"
                className="profile-dropdown-item profile-dropdown-item--danger"
                onClick={handleLogout}
                disabled={isLoggingOut}
              >
                {isLoggingOut ? "Signing out..." : "Logout"}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
