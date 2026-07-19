"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import styles from "./login.module.css";

/**
 * Login / Signup page for StadiumIQ.
 *
 * Modes:
 * - "login"  → email + password credentials sign-in  (+ Google OAuth button)
 * - "signup" → name + email + password registration → auto-login after success
 */

function AuthForm() {
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") ?? "/dashboard";
  const urlError = params.get("error");

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedPersona, setSelectedPersona] = useState<"fan" | "organizer" | "volunteer" | "staff">("fan");
  const [error, setError] = useState(
    urlError === "CredentialsSignin"
      ? "Invalid email or password. Please try again."
      : urlError === "Configuration"
      ? "OAuth configuration error. Please use email login."
      : ""
  );
  const [success, setSuccess] = useState("");

  /** After any successful sign-in, patch the persona in DB then reload */
  const applyPersonaAndRedirect = async (destination: string) => {
    try {
      await fetch("/api/user/persona", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persona: selectedPersona }),
      });
    } catch { /* best-effort */ }
    window.location.href = destination;
  };

  const reset = () => {
    setError("");
    setSuccess("");
    setName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
  };

  /** Validate password strength client-side */
  const validatePassword = (pw: string): string | null => {
    if (pw.length < 8) return "Password must be at least 8 characters.";
    if (!/[A-Z]/.test(pw)) return "Password must contain an uppercase letter.";
    if (!/[0-9]/.test(pw)) return "Password must contain a number.";
    return null;
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    // Store chosen persona in cookie so the server can read it during OAuth callback
    document.cookie = `pendingPersona=${selectedPersona}; path=/; max-age=120`;
    signIn("google", { callbackUrl });
  };

  const handleCredentialsLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await signIn("credentials", {
        redirect: false,
        email,
        password,
        persona: selectedPersona,
        callbackUrl,
      });

      if (result?.error) {
        setError("Invalid email or password. Please try again.");
        setLoading(false);
      } else {
        await applyPersonaAndRedirect(callbackUrl);
      }
    } catch {
      setError("Sign in failed. Please try again.");
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (name.trim().length < 2) {
      setError("Name must be at least 2 characters.");
      return;
    }
    const pwError = validatePassword(password);
    if (pwError) { setError(pwError); return; }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      // 1. Create the account via our signup API
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim().toLowerCase(), password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Signup failed.");
        setLoading(false);
        return;
      }

      // 2. Account created — switch to Sign In tab with email pre-filled
      // Using a direct redirect avoids NextAuth v5 CSRF token race conditions
      // that occur when calling signIn({ redirect: false }) immediately after signup.
      setSuccess("Account created! Please sign in with your new credentials.");
      const createdEmail = email.trim().toLowerCase();
      const createdPassword = password;

      // Brief pause so user sees the success message, then auto-sign-in via redirect
      await new Promise((resolve) => setTimeout(resolve, 800));

      // Switch to login mode with email pre-filled
      setMode("login");
      setError("");
      setSuccess("Account created! Enter your password to sign in.");
      setEmail(createdEmail);
      setPassword(createdPassword);
      setConfirmPassword("");
      setName("");
      setLoading(false);
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  const passwordStrength = (): { label: string; color: string; width: string } => {
    if (!password) return { label: "", color: "transparent", width: "0%" };
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    if (password.length >= 12) score++;
    if (score <= 1) return { label: "Weak", color: "#ef4444", width: "25%" };
    if (score <= 2) return { label: "Fair", color: "#f97316", width: "50%" };
    if (score <= 3) return { label: "Good", color: "#f59e0b", width: "75%" };
    return { label: "Strong", color: "#22c55e", width: "100%" };
  };

  const strength = passwordStrength();

  const PERSONA_OPTIONS: { id: "fan" | "organizer" | "volunteer" | "staff"; label: string; emoji: string; desc: string; color: string }[] = [
    { id: "fan",       label: "Fan",       emoji: "🏟️", desc: "Navigate, explore & enjoy",    color: "#3b82f6" },
    { id: "volunteer", label: "Volunteer",  emoji: "🙋", desc: "Assist fans & escalate issues", color: "#22c55e" },
    { id: "staff",     label: "Staff",      emoji: "🔧", desc: "Manage facilities & safety",    color: "#8b5cf6" },
    { id: "organizer", label: "Organizer",  emoji: "📋", desc: "Operational intelligence",     color: "#f59e0b" },
  ];

  return (
    <main className={styles.page} role="main">
      {/* Animated background */}
      <div className={styles.bg} aria-hidden="true">
        <div className={styles.blob1} />
        <div className={styles.blob2} />
        <div className={styles.blob3} />
        <div className={styles.grid} />
      </div>

      <div className={styles.container}>
        {/* Logo */}
        <div className={styles.logo} aria-label="StadiumIQ">
          <span aria-hidden="true">🏟️</span>
          <span className={styles.logoText}>StadiumIQ</span>
        </div>

        <div className={styles.card}>
          {/* FIFA badge */}
          <div className={styles.fifaBadge} aria-label="FIFA World Cup 2026">
            <span aria-hidden="true">⚽</span> FIFA World Cup 2026
          </div>

          {/* Tab switcher */}
          <div className={styles.tabs} role="tablist" aria-label="Authentication mode">
            <button
              className={`${styles.tab} ${mode === "login" ? styles.tabActive : ""}`}
              onClick={() => { setMode("login"); reset(); }}
              role="tab"
              aria-selected={mode === "login"}
              aria-controls="login-panel"
              id="login-tab"
              type="button"
            >
              Sign In
            </button>
            <button
              className={`${styles.tab} ${mode === "signup" ? styles.tabActive : ""}`}
              onClick={() => { setMode("signup"); reset(); }}
              role="tab"
              aria-selected={mode === "signup"}
              aria-controls="signup-panel"
              id="signup-tab"
              type="button"
            >
              Create Account
            </button>
          </div>

          {/* Error / success banners */}
          {error && (
            <div className={styles.errorBanner} role="alert" aria-live="assertive">
              <span aria-hidden="true">⚠️</span> {error}
            </div>
          )}
          {success && (
            <div className={styles.successBanner} role="status" aria-live="polite">
              <span aria-hidden="true">✓</span> {success}
            </div>
          )}

          {/* ─── PERSONA PICKER (shown on both tabs) ─── */}
          <div className={styles.personaSection} role="group" aria-labelledby="persona-label">
            <p id="persona-label" className={styles.personaLabel}>I am a…</p>
            <div className={styles.personaGrid}>
              {PERSONA_OPTIONS.map(p => (
                <button
                  key={p.id}
                  type="button"
                  className={`${styles.personaBtn} ${selectedPersona === p.id ? styles.personaBtnActive : ""}`}
                  onClick={() => setSelectedPersona(p.id)}
                  role="radio"
                  aria-checked={selectedPersona === p.id}
                  aria-label={`Select persona: ${p.label} — ${p.desc}`}
                  id={`persona-${p.id}`}
                  style={selectedPersona === p.id
                    ? { borderColor: p.color, background: `${p.color}14`, boxShadow: `0 0 14px ${p.color}25` }
                    : {}}
                >
                  <span className={styles.personaEmoji}>{p.emoji}</span>
                  <span className={styles.personaName} style={selectedPersona === p.id ? { color: p.color } : {}}>{p.label}</span>
                  <span className={styles.personaDesc}>{p.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* ─── LOGIN PANEL ─── */}
          {mode === "login" && (
            <div id="login-panel" role="tabpanel" aria-labelledby="login-tab">
              <form onSubmit={handleCredentialsLogin} noValidate>
                <div className={styles.fieldGroup}>
                  <div className={styles.field}>
                    <label htmlFor="login-email">Email address</label>
                    <input
                      id="login-email"
                      type="email"
                      className={`input ${styles.inputField}`}
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      autoComplete="email"
                      aria-required="true"
                      disabled={loading}
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="login-password">Password</label>
                    <div className={styles.passwordWrap}>
                      <input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        className={`input ${styles.inputField}`}
                        placeholder="Your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        autoComplete="current-password"
                        aria-required="true"
                        disabled={loading}
                      />
                      <button
                        type="button"
                        className={styles.eyeBtn}
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        tabIndex={0}
                      >
                        {showPassword ? "🙈" : "👁️"}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  id="signin-btn"
                  type="submit"
                  className={`btn btn-primary btn-lg ${styles.submitBtn}`}
                  disabled={loading || !email || !password}
                  aria-label="Sign in to your account"
                >
                  {loading ? (
                    <><span className="spinner" aria-hidden="true" /> Signing in...</>
                  ) : (
                    "Sign In →"
                  )}
                </button>
              </form>

              <div className={styles.orDivider} role="separator" aria-label="or">
                <span>or</span>
              </div>

              <button
                id="google-signin-btn"
                type="button"
                className={styles.googleBtn}
                onClick={handleGoogleSignIn}
                disabled={loading}
                aria-label="Sign in with Google account"
              >
                <GoogleIcon />
                Continue with Google
              </button>

              <p className={styles.switchHint}>
                Don't have an account?{" "}
                <button
                  type="button"
                  className={styles.switchLink}
                  onClick={() => { setMode("signup"); reset(); }}
                  aria-label="Switch to create account"
                >
                  Create one free
                </button>
              </p>
            </div>
          )}

          {/* ─── SIGNUP PANEL ─── */}
          {mode === "signup" && (
            <div id="signup-panel" role="tabpanel" aria-labelledby="signup-tab">
              <form onSubmit={handleSignup} noValidate>
                <div className={styles.fieldGroup}>
                  <div className={styles.field}>
                    <label htmlFor="signup-name">Full name</label>
                    <input
                      id="signup-name"
                      type="text"
                      className={`input ${styles.inputField}`}
                      placeholder="Lionel Messi"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      minLength={2}
                      maxLength={100}
                      autoComplete="name"
                      aria-required="true"
                      disabled={loading}
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="signup-email">Email address</label>
                    <input
                      id="signup-email"
                      type="email"
                      className={`input ${styles.inputField}`}
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      autoComplete="email"
                      aria-required="true"
                      disabled={loading}
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="signup-password">
                      Password
                      {strength.label && (
                        <span className={styles.strengthLabel} style={{ color: strength.color }}>
                          {" "}· {strength.label}
                        </span>
                      )}
                    </label>
                    <div className={styles.passwordWrap}>
                      <input
                        id="signup-password"
                        type={showPassword ? "text" : "password"}
                        className={`input ${styles.inputField}`}
                        placeholder="Min 8 chars, 1 uppercase, 1 number"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        aria-required="true"
                        aria-describedby="pw-strength"
                        disabled={loading}
                      />
                      <button
                        type="button"
                        className={styles.eyeBtn}
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? "🙈" : "👁️"}
                      </button>
                    </div>
                    {password && (
                      <div
                        className={styles.strengthBar}
                        role="progressbar"
                        id="pw-strength"
                        aria-valuenow={parseInt(strength.width)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`Password strength: ${strength.label}`}
                      >
                        <div
                          className={styles.strengthFill}
                          style={{ width: strength.width, background: strength.color }}
                        />
                      </div>
                    )}
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="signup-confirm">Confirm password</label>
                    <input
                      id="signup-confirm"
                      type={showPassword ? "text" : "password"}
                      className={`input ${styles.inputField} ${
                        confirmPassword && confirmPassword !== password ? styles.inputError : ""
                      }`}
                      placeholder="Repeat your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      autoComplete="new-password"
                      aria-required="true"
                      aria-describedby={confirmPassword !== password ? "confirm-error" : undefined}
                      disabled={loading}
                    />
                    {confirmPassword && confirmPassword !== password && (
                      <p id="confirm-error" className={styles.fieldError} role="alert">
                        Passwords do not match
                      </p>
                    )}
                  </div>
                </div>

                <button
                  id="signup-btn"
                  type="submit"
                  className={`btn btn-primary btn-lg ${styles.submitBtn}`}
                  disabled={loading || !name || !email || !password || !confirmPassword}
                  aria-label="Create your StadiumIQ account"
                >
                  {loading ? (
                    <><span className="spinner" aria-hidden="true" /> Creating account...</>
                  ) : (
                    "Create Account →"
                  )}
                </button>
              </form>

              <div className={styles.orDivider} role="separator" aria-label="or">
                <span>or</span>
              </div>

              <button
                type="button"
                className={styles.googleBtn}
                onClick={handleGoogleSignIn}
                disabled={loading}
                aria-label="Sign up with Google account"
              >
                <GoogleIcon />
                Sign up with Google
              </button>

              <p className={styles.switchHint}>
                Already have an account?{" "}
                <button
                  type="button"
                  className={styles.switchLink}
                  onClick={() => { setMode("login"); reset(); }}
                  aria-label="Switch to sign in"
                >
                  Sign in
                </button>
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className={styles.footer}>
          Secured with bcrypt · Powered by Groq · MongoDB Atlas
        </p>
      </div>
    </main>
  );
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div style={{ background: "#0a0f1e", minHeight: "100vh" }} />}>
      <AuthForm />
    </Suspense>
  );
}
