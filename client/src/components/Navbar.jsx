import { Link, NavLink, useMatch, useNavigate } from "react-router-dom";
import "./Navbar.css";
import { useRef, useState } from "react";
import { useFavorites } from "../favorites";
import { notify } from "../notify";
import AlertBell from "./AlertBell";

function Navbar() {
  const navigate = useNavigate();
  const isHome = useMatch("/");
  const [open, setOpen] = useState(false);
  const menuButton = useRef(null);
  const [dark, setDark] = useState(document.documentElement.dataset.theme === "dark");
  const count = useFavorites().length;

  function switchTheme() {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setDark(!dark);
    localStorage.setItem("paw:theme", next);
  }

  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "null");

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    notify("Signed out");

    navigate("/login");
  };

  return (
    <nav className="navbar" aria-label="Main navigation" onKeyDown={event => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        menuButton.current.focus();
      }
    }}>
      <Link to="/" className="navbar-logo">
        <svg viewBox="0 0 32 32" width="38" height="38" aria-hidden="true" fill="currentColor">
          <ellipse cx="6" cy="13" rx="3" ry="4" />
          <ellipse cx="12.5" cy="7.5" rx="3" ry="4.5" />
          <ellipse cx="20" cy="7.5" rx="3" ry="4.5" />
          <ellipse cx="26" cy="13" rx="3" ry="4" />
          <path d="M6 24c0-4 6-10 10-10s10 6 10 10c0 7-7 3-10 3S6 31 6 24Z" />
        </svg>
        PawConnect
      </Link>

      {token && ["admin", "shelter"].includes(user?.role) && <AlertBell role={user.role} />}
      <button className="nav-icon theme-switch" onClick={switchTheme}
        aria-label={dark ? "Use light mode" : "Use dark mode"} title={dark ? "Light mode" : "Dark mode"}>
        <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" aria-hidden="true">
          {dark ? <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/></>
            : <path d="M21 14A9 9 0 0 1 10 3a8 8 0 0 0 11 11Z"/>}
        </svg>
      </button>
      <button ref={menuButton} className="nav-icon nav-menu" aria-expanded={open} aria-controls="nav-links"
        aria-label={open ? "Close navigation" : "Open navigation"} onClick={() => setOpen(!open)}>
        {open ? "×" : "☰"}
      </button>
      <div id="nav-links" className="navbar-links" data-open={open} onClick={() => setOpen(false)}>
        {!isHome && <NavLink to="/" end>Home</NavLink>}

        {!token && (
          <>
            <NavLink to="/login">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="12" cy="7" r="4" />
                <path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2" />
              </svg>
              Login
            </NavLink>
            <NavLink to="/animals">Find a Pet</NavLink>
            <NavLink to="/register" className="register-btn">
              Register
            </NavLink>
          </>
        )}

        {token && user?.role === "adopter" && (
          <>
            <NavLink to="/animals">Find a Pet</NavLink>
            <NavLink to="/adopter/applications">
              My Applications
            </NavLink>
          </>
        )}

        {token && user?.role === "shelter" && (
          <>
            <NavLink to="/shelter/dashboard">
              Shelter Dashboard
            </NavLink>

            <NavLink to="/shelter/applications">
              Adoption Applications
            </NavLink>
          </>
        )}
        {token && user?.role === "admin" && (
          <NavLink to="/admin/dashboard">Admin Dashboard</NavLink>
        )}
        <NavLink to="/favorites">♡ Favourites ({count})</NavLink>
        {token && <NavLink className="password-link" to="/change-password">Change Password</NavLink>}
        {token && (
          <button type="button" onClick={handleLogout} className="logout-btn">
            Logout
          </button>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
