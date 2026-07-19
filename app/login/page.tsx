"use client";

import Link from "next/link";
import styles from "./login.module.css";

/**
 * Login page with Google OAuth sign-in for StadiumIQ.
 * Accessible: ARIA labels, keyboard navigation, focus management.
 */
export default function LoginPage() {
  const handleGoogleSignIn = () => {
    window.location.href = "/api/auth/signin/google?callbackUrl=/dashboard";
  };

  return (
    <main className={styles.page} role="main">
      <div className={styles.bg} aria-hidden="true">
        <div className={styles.blob1} />
        <div className={styles.blob2} />
        <div className={styles.grid} />
      </div>

      <div className={styles.container}>
        {/* Logo */}
        <div className={styles.logo} aria-label="StadiumIQ logo">
          <span className={styles.logoIcon} aria-hidden="true">🏟️</span>
          <span className={styles.logoText}>StadiumIQ</span>
        </div>

        {/* Card */}
        <div className={styles.card} role="region" aria-label="Sign in form">
          <div className={styles.badge} aria-label="FIFA World Cup 2026">
            <span aria-hidden="true">⚽</span> FIFA World Cup 2026
          </div>

          <h1 className={styles.title}>Welcome to StadiumIQ</h1>
          <p className={styles.subtitle}>
            Your AI-powered stadium companion. Navigate smarter, stay informed, and enjoy the beautiful game.
          </p>

          {/* Features list */}
          <ul className={styles.features} aria-label="Platform features">
            {[
              { icon: "🧭", text: "Smart stadium navigation" },
              { icon: "🌍", text: "10+ language support" },
              { icon: "📊", text: "Real-time crowd insights" },
              { icon: "🤖", text: "GenAI operations assistant" },
            ].map((f) => (
              <li key={f.text} className={styles.feature}>
                <span aria-hidden="true">{f.icon}</span>
                <span>{f.text}</span>
              </li>
            ))}
          </ul>

          <div className={styles.divider} role="separator" />

          {/* Sign in button */}
          <button
            id="google-signin-btn"
            className={styles.googleBtn}
            onClick={handleGoogleSignIn}
            aria-label="Sign in with Google account"
            type="button"
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Continue with Google
          </button>

          <p className={styles.terms}>
            By signing in, you agree to our{" "}
            <a href="#" aria-label="Terms of service">Terms of Service</a>{" "}
            and{" "}
            <a href="#" aria-label="Privacy policy">Privacy Policy</a>.
          </p>
        </div>

        {/* Footer */}
        <p className={styles.footer}>
          Powered by Groq · Llama 3.3 70B · MongoDB Atlas
        </p>
      </div>
    </main>
  );
}
