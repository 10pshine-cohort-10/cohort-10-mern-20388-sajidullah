import { ReactNode } from "react";

export interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export const AuthLayout = ({ title, subtitle, children }: AuthLayoutProps) => {
  return (
    <main className="auth-wrapper">
      <section className="auth-card">
        <div className="auth-brand">
          <span className="auth-brand-dot" aria-hidden="true" />
          <span className="auth-brand-name">Notes App</span>
        </div>
        <h1 className="auth-title">{title}</h1>
        <p className="auth-subtitle">{subtitle}</p>
        {children}
      </section>
    </main>
  );
};
