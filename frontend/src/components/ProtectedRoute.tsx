import { ReactNode, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { getMe } from "../services/authService";
import {
  clearAuthSession,
  getStoredToken,
  saveAuthSession,
} from "../utils/authStorage";

export interface ProtectedRouteProps {
  children: ReactNode;
}

export const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const [status, setStatus] = useState<"checking" | "authenticated" | "unauthenticated">(
    () => (getStoredToken() ? "checking" : "unauthenticated")
  );

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setStatus("unauthenticated");
      return;
    }

    let isMounted = true;

    const verifySession = async (): Promise<void> => {
      try {
        const user = await getMe();
        if (isMounted) {
          saveAuthSession(token, user);
          setStatus("authenticated");
        }
      } catch {
        clearAuthSession();
        if (isMounted) {
          setStatus("unauthenticated");
        }
      }
    };

    void verifySession();

    return () => {
      isMounted = false;
    };
  }, []);

  if (status === "checking") {
    return <div className="loading-screen">Verifying your session...</div>;
  }

  if (status === "unauthenticated") {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};
