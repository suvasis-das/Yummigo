import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { LuChefHat } from "react-icons/lu";
import { FaUser } from "react-icons/fa6";
import Modal from "./Modal";
import InputForm from "./InputForm";
import SettingsModal from "./SettingsModal";
import {
  AUTH_CHANGE_EVENT,
  clearAuthSession,
  getAuthToken,
  getStoredUser,
} from "../constants";

export default function Navbar() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [token, setToken] = useState(() => getAuthToken());
  const [user, setUser] = useState(() => getStoredUser());
  const navigate = useNavigate();
  const location = useLocation();
  const menuRef = useRef(null);

  const isLoggedIn = Boolean(token);

  useEffect(() => {
    const syncAuth = () => {
      setToken(getAuthToken());
      setUser(getStoredUser());
    };
    window.addEventListener(AUTH_CHANGE_EVENT, syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleLogout = () => {
    clearAuthSession();
    setMenuOpen(false);
    if (
      location.pathname === "/myRecipe" ||
      location.pathname === "/addRecipe" ||
      location.pathname.startsWith("/editRecipe")
    ) {
      navigate("/");
    }
  };

  const handleProtectedNav = (e) => {
    if (!isLoggedIn) {
      e.preventDefault();
      setAuthModalOpen(true);
    }
  };

  const handleAvatarClick = () => {
    if (!isLoggedIn) {
      setAuthModalOpen(true);
    } else {
      setMenuOpen((prev) => !prev);
    }
  };

  const userInitial = user?.email ? user.email.charAt(0).toUpperCase() : "";

  return (
    <>
      <header className="navbar">
        <div className="navbar-inner">
          <NavLink to="/" className="brand">
            <LuChefHat className="brand-icon" aria-hidden="true" />
            <span className="brand-text">YUMMIGO</span>
          </NavLink>

          <nav className="nav-right" aria-label="Main navigation">
            <ul className="nav-links">
              <li>
                <NavLink to="/" end>
                  Home
                </NavLink>
              </li>
              <li>
                <NavLink to="/myRecipe" onClick={handleProtectedNav}>
                  My Recipes
                </NavLink>
              </li>
              <li>
                <NavLink to="/favRecipe">Favorites</NavLink>
              </li>
              <li>
                <button
                  type="button"
                  className="nav-text-btn"
                  onClick={() => setSettingsOpen(true)}
                >
                  Settings
                </button>
              </li>
            </ul>

            <div className="profile-menu-wrap" ref={menuRef}>
              <button
                type="button"
                className={`avatar-btn ${isLoggedIn ? "is-logged-in" : ""}`}
                onClick={handleAvatarClick}
                aria-label={isLoggedIn ? `Account menu for ${user?.email}` : "Login or Sign Up"}
                title={isLoggedIn ? user?.email : "Login / Sign Up"}
              >
                {isLoggedIn && userInitial ? userInitial : <FaUser aria-hidden="true" />}
              </button>

              {menuOpen && isLoggedIn ? (
                <div className="profile-dropdown" role="menu">
                  <div className="profile-dropdown-header">
                    <span className="profile-dropdown-label">Signed in as</span>
                    <strong className="profile-dropdown-email">{user?.email}</strong>
                  </div>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate("/addRecipe");
                    }}
                  >
                    + Share a Recipe
                  </button>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate("/myRecipe");
                    }}
                  >
                    My Recipes
                  </button>
                  <button
                    type="button"
                    className="dropdown-item dropdown-danger"
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </div>
              ) : null}
            </div>
          </nav>
        </div>
      </header>

      {authModalOpen && (
        <Modal onClose={() => setAuthModalOpen(false)}>
          <InputForm setIsOpen={() => setAuthModalOpen(false)} />
        </Modal>
      )}

      {settingsOpen && (
        <Modal onClose={() => setSettingsOpen(false)}>
          <SettingsModal
            onClose={() => setSettingsOpen(false)}
            user={user}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        </Modal>
      )}
    </>
  );
}
