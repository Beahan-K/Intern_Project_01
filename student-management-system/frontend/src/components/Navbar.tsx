import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { GraduationCap, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, studentProfile, isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    setMenuOpen(false);
    navigate('/login');
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <NavLink to={isAuthenticated ? '/dashboard' : '/login'} className="site-logo">
          <GraduationCap size={24} aria-hidden="true" />
          <span>ScholarHub</span>
        </NavLink>

        <nav className="site-nav" aria-label="Primary">
          <button
            type="button"
            className="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="primary-nav-menu"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            <span>Menu</span>
          </button>

          <ul
            id="primary-nav-menu"
            className={`nav-list ${menuOpen ? 'is-open' : ''}`}
          >
            {isAuthenticated ? (
              <>
                <li>
                  <NavLink
                    to="/dashboard"
                    className="nav-link"
                    onClick={() => setMenuOpen(false)}
                  >
                    Dashboard
                  </NavLink>
                </li>
                <li className="nav-user-pill">
                  <span className="nav-user-name">{user?.fullName}</span>
                  {studentProfile?.studentCode && (
                    <span className="nav-user-code">{studentProfile.studentCode}</span>
                  )}
                </li>
                <li>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm nav-logout-btn"
                    onClick={handleLogout}
                  >
                    <LogOut size={16} aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </li>
              </>
            ) : (
              <>
                <li>
                  <NavLink
                    to="/login"
                    className="nav-link"
                    onClick={() => setMenuOpen(false)}
                  >
                    Sign in
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/register"
                    className="nav-link nav-link-cta"
                    onClick={() => setMenuOpen(false)}
                  >
                    Student registration
                  </NavLink>
                </li>
              </>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
}
