"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Session } from "next-auth";
import styles from "./Navbar.module.css";

interface NavbarProps {
  /** The current authenticated session */
  session: Session;
}

// SVG persona icons
const IcoFan  = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 000 20M2 12h20"/></svg>;
const IcoOrg  = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>;
const IcoVol  = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>;
const IcoStf  = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>;
const IcoHome = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;

const PERSONA_LABELS: Record<string, { label: string; Icon: ()=>React.ReactNode }> = {
  fan:       { label: "Fan",       Icon: IcoFan  },
  organizer: { label: "Organizer", Icon: IcoOrg  },
  volunteer: { label: "Volunteer", Icon: IcoVol  },
  staff:     { label: "Staff",     Icon: IcoStf  },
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
          <IcoHome/>
          <span>StadiumIQ</span>
        </Link>

        {/* Nav links */}
        <nav className={styles.links} role="navigation" aria-label="Main navigation">
          {[
            { href: "/dashboard",      label: "Dashboard" },
            { href: "/assistant",      label: "AI Assistant" },
            { href: "/navigation",     label: "Navigate" },
            { href: "/alerts",         label: "Alerts" },
            { href: "/lost-found",     label: "Lost & Found" },
            { href: "/sustainability", label: "Eco Tracker" },
            { href: "/accessibility",  label: "A11y Scanner" },
            { href: "/announcements",  label: "Announcements" },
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
            {(() => { const p = PERSONA_LABELS[persona]; return p ? <><p.Icon/> {p.label}</> : persona; })()}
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
