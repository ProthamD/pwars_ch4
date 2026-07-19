"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Session } from "next-auth";
import styles from "./Navbar.module.css";

interface NavbarProps {
  /** The current authenticated session */
  session: Session;
}

const PERSONA_LABELS: Record<string, string> = {
  fan: "⚽ Fan",
  organizer: "📋 Organizer",
  volunteer: "🤝 Volunteer",
  staff: "🔧 Staff",
};

/**
 * Sticky top navigation bar with persona indicator and sign-out.
 */
export default function Navbar({ session }: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const persona = (session.user as { persona?: string }).persona ?? "fan";

  const handleSignOut = () => {
    window.location.href = "/api/auth/signout";
  };

  return (
    <header className={styles.navbar} role="banner">
      <div className={styles.inner}>
        {/* Logo */}
        <Link href="/dashboard" className={styles.logo} aria-label="StadiumIQ home">
          <span aria-hidden="true">🏟️</span>
          <span>StadiumIQ</span>
        </Link>

        {/* Nav links */}
        <nav className={styles.links} role="navigation" aria-label="Main navigation">
          {[
            { href: "/dashboard", label: "Dashboard" },
            { href: "/assistant", label: "AI Assistant" },
            { href: "/navigation", label: "Navigate" },
            { href: "/alerts", label: "Alerts" },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`${styles.link} ${pathname === link.href ? styles.active : ""}`}
              aria-current={pathname === link.href ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right side */}
        <div className={styles.right}>
          <span className={`${styles.persona} ${styles[`persona_${persona}`]}`} aria-label={`Current role: ${persona}`}>
            {PERSONA_LABELS[persona] ?? persona}
          </span>

          <button
            onClick={handleSignOut}
            className={styles.signout}
            aria-label="Sign out of StadiumIQ"
            type="button"
          >
            Sign out
          </button>

          {session.user?.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={session.user.image}
              alt={`${session.user.name} avatar`}
              className={styles.avatar}
              width={36}
              height={36}
            />
          )}
        </div>
      </div>
    </header>
  );
}
