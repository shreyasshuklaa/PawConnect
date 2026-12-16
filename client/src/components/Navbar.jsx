import { Link, NavLink, useMatch, useNavigate } from "react-router-dom";
import "./Navbar.css";

function Navbar() {
  const navigate = useNavigate();
  const isHome = useMatch("/");

  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "null");

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login");
  };

  return (
    <nav className="navbar" aria-label="Main navigation">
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

      <div className="navbar-links">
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
