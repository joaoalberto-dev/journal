import { Link, NavLink } from "react-router";
import { todayKey } from "../lib/date";
import { useTheme } from "../lib/theme";
import "./header.css";

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Header() {
  const { theme, toggle } = useTheme();
  const next = theme === "dark" ? "light" : "dark";

  return (
    <header className="site-header">
      <nav className="site-nav" aria-label="Main">
        <Link to={`/day/${todayKey()}`} className="brand">
          Journal
        </Link>
        <div className="site-nav-links">
          <NavLink to={`/day/${todayKey()}`}>Today</NavLink>
          <NavLink to="/all">All entries</NavLink>
          <button
            type="button"
            className="icon-button"
            onClick={toggle}
            aria-label={`Switch to ${next} mode`}
            title={`${next === "dark" ? "Dark" : "Light"} mode`}
          >
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </nav>
    </header>
  );
}
