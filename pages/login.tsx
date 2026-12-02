import React, { useState } from "react";
import { Navigate } from "react-router-dom";
import { Shield, Lock } from "lucide-react";
import { useAuth } from "../helpers/useAuth";
import { PasswordLoginForm } from "../components/PasswordLoginForm";
import { PasswordRegisterForm } from "../components/PasswordRegisterForm";
import { AuthLoadingState } from "../components/AuthLoadingState";
import styles from "./login.module.css";

type Mode = "login" | "register";

export default function LoginPage() {
  const { authState } = useAuth();
  const [mode, setMode] = useState<Mode>("login");

  if (authState.type === "loading") {
    return <AuthLoadingState title="Loading" />;
  }

  if (authState.type === "authenticated") {
    return <Navigate to="/" replace />;
  }

  return (
    <>
      <title>Sign in · Family Safety Circle</title>
      <meta
        name="description"
        content="Sign in to share your location with your family — only with everyone's consent."
      />
      <div className={styles.page}>
        <div className={styles.card}>
          <div className={styles.header}>
            <span className={styles.brandMark}>
              <Shield size={24} />
            </span>
            <h1 className={styles.title}>Family Safety Circle</h1>
            <p className={styles.subtitle}>
              {mode === "login"
                ? "Welcome back. Sign in to your circle."
                : "Create an account to start or join a family circle."}
            </p>
          </div>

          <div className={styles.modeTabs} role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={`${styles.modeTab} ${mode === "login" ? styles.modeTabActive : ""}`}
              onClick={() => setMode("login")}
            >
              Log in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={`${styles.modeTab} ${mode === "register" ? styles.modeTabActive : ""}`}
              onClick={() => setMode("register")}
            >
              Create account
            </button>
          </div>

          {mode === "login" ? (
            <PasswordLoginForm />
          ) : (
            <PasswordRegisterForm />
          )}

          <div className={styles.consentNote}>
            <Lock size={14} />
            <span>
              Your location is never shared until you turn sharing on yourself.
              Everyone in a circle can see who is sharing.
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
