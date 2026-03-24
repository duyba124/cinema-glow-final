import {
  useState,
  useEffect,
  useRef,
  useCallback,
  KeyboardEvent,
} from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import type { Movie } from "@/data/movies";
import { searchMovies } from "@/services/movieService";
import { useAuth } from "@/context/AuthContext";
import "../styles/navbar.css";

// ─── Debounce hook ────────────────────────────────────────────────────────────
function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

// ─── Nav links ────────────────────────────────────────────────────────────────
const NAV_LINKS = [
  { href: "/", label: "Trang Chủ" },
  { href: "/movies", label: "Phim" },
  { href: "/cinemas", label: "Rạp Chiếu" },
  { href: "/showtimes", label: "Lịch Chiếu" },
];

// ─── Component ────────────────────────────────────────────────────────────────
const Navbar = () => {
  const { user, isLoggedIn, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // ── Scroll shadow ──
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // ── Search ──────────────────────────────────────────────────────────────────
  const [searchOpen,    setSearchOpen]    = useState(false);
  const [searchRaw,     setSearchRaw]     = useState("");
  const [searchResults, setSearchResults] = useState<Movie[]>([]);
  const debouncedQuery = useDebounce(searchRaw, 400);
  const searchRef      = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Call API for search results
  useEffect(() => {
    if (!debouncedQuery.trim()) { setSearchResults([]); return; }
    searchMovies(debouncedQuery)
      .then(setSearchResults)
      .catch(() => setSearchResults([]));
  }, [debouncedQuery]);

  // Close search on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        closeSearch();
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Escape key closes search
  const handleSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") closeSearch();
  };

  const openSearch = () => {
    setSearchOpen(true);
    setTimeout(() => searchInputRef.current?.focus(), 50);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchRaw("");
  };

  const handleResultClick = (movie: Movie) => {
    closeSearch();
    navigate(`/movie/${movie.id}`);
  };

  // ── User dropdown ────────────────────────────────────────────────────────────
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleLogout = useCallback(() => {
    logout();
    setUserMenuOpen(false);
    navigate("/");
  }, [logout, navigate]);

  // ── Mobile menu ───────────────────────────────────────────────────────────────
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Prevent body scroll when mobile menu open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((w) => w[0])
        .slice(-2)
        .join("")
        .toUpperCase()
    : "?";

  return (
    <>
      {/* ─── Main Navbar ─────────────────────────────────────────────────────── */}
      <nav className={`navbar${scrolled ? " navbar--scrolled" : ""}`}>
        <div className="navbar-inner">

          {/* Logo */}
          <a
            className="navbar-logo"
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate("/");
            }}
          >
            <div className="logo-icon">
              {/* Film reel icon */}
              <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M18 3v2h-2V3H8v2H6V3H4v18h2v-2h2v2h8v-2h2v2h2V3h-2zM8 17H6v-2h2v2zm0-4H6v-2h2v2zm0-4H6V7h2v2zm10 8h-2v-2h2v2zm0-4h-2v-2h2v2zm0-4h-2V7h2v2z" />
              </svg>
            </div>
            <span className="logo-text">
              Cine<span>X</span>
            </span>
          </a>

          {/* Desktop nav links */}
          <ul className="navbar-nav">
            {NAV_LINKS.map((link) => (
              <li key={link.href} className="nav-item">
                <NavLink
                  to={link.href}
                  end={link.href === "/"}
                  className={({ isActive }) =>
                    `nav-link${isActive ? " nav-link--active" : ""}`
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>

          {/* Right actions */}
          <div className="navbar-actions">

            {/* ── Search ── */}
            <div className="search-wrapper" ref={searchRef}>
              <button
                className={`search-toggle-btn${searchOpen ? " search-toggle-btn--open" : ""}`}
                onClick={searchOpen ? closeSearch : openSearch}
                aria-label="Search movies"
              >
                {/* Search icon */}
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.35-4.35" />
                </svg>
              </button>

              {searchOpen && (
                <div className="search-dropdown" role="search">
                  <div className="search-input-wrapper">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="11" cy="11" r="8" />
                      <path d="m21 21-4.35-4.35" />
                    </svg>
                    <input
                      ref={searchInputRef}
                      className="search-input"
                      type="text"
                      placeholder="Tìm kiếm phim..."
                      value={searchRaw}
                      onChange={(e) => setSearchRaw(e.target.value)}
                      onKeyDown={handleSearchKeyDown}
                      aria-label="Search movies"
                      autoComplete="off"
                    />
                    {searchRaw && (
                      <button className="search-clear-btn" onClick={() => setSearchRaw("")} aria-label="Clear search">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M18 6 6 18M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>

                  {/* Results */}
                  <div className="search-results" role="listbox">
                    {!debouncedQuery.trim() && (
                      <p className="search-hint">Nhập tên phim để tìm kiếm...</p>
                    )}
                    {debouncedQuery.trim() && searchResults.length === 0 && (
                      <p className="search-hint">Không tìm thấy phim phù hợp</p>
                    )}
                    {searchResults.map((movie) => (
                      <button
                        key={movie.id}
                        className="search-result-item"
                        role="option"
                        onClick={() => handleResultClick(movie)}
                      >
                        <img
                          src={movie.poster}
                          alt={movie.title}
                          className="search-result-poster"
                          loading="lazy"
                        />
                        <div className="search-result-info">
                          <span className="search-result-title">{movie.title}</span>
                          <span className="search-result-meta">
                            {movie.genre.slice(0, 2).join(" · ")} &nbsp;·&nbsp; ⭐ {movie.rating}
                          </span>
                        </div>
                        <svg className="search-result-arrow" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m9 18 6-6-6-6" />
                        </svg>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* ── Auth section ── */}
            {isLoggedIn && user ? (
              /* Logged-in: avatar + dropdown */
              <div className="user-menu-wrapper" ref={userMenuRef}>
                <button
                  className="user-avatar-btn"
                  onClick={() => setUserMenuOpen((o) => !o)}
                  aria-label="User menu"
                  aria-expanded={userMenuOpen}
                >
                  {initials}
                  <span className="user-online-dot" />
                </button>

                {userMenuOpen && (
                  <div className="user-dropdown" role="menu">
                    {/* User info header */}
                    <div className="user-dropdown-header">
                      <div className="user-dropdown-avatar">{initials}</div>
                      <div>
                        <p className="user-dropdown-name">{user.name}</p>
                        <p className="user-dropdown-email">{user.email}</p>
                      </div>
                    </div>
                    <div className="user-dropdown-divider" />

                    {(user.role?.toUpperCase() === "ADMIN" || user.email === "admin@cinema.com") && (
                      <button
                        className="user-dropdown-item"
                        role="menuitem"
                        onClick={() => {
                          setUserMenuOpen(false);
                          navigate("/admin");
                        }}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                          <line x1="3" y1="9" x2="21" y2="9"/>
                          <line x1="9" y1="21" x2="9" y2="9"/>
                        </svg>
                        Trang Quản Trị
                      </button>
                    )}

                    {(user.role?.toUpperCase() === "OWNER" || user.email === "owner@cinema.com") && (
                      <button
                        className="user-dropdown-item"
                        role="menuitem"
                        onClick={() => {
                          setUserMenuOpen(false);
                          navigate("/owner");
                        }}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                          <line x1="4" x2="4" y1="22" y2="15" />
                        </svg>
                        Kênh Đối Tác
                      </button>
                    )}

                    <button
                      className="user-dropdown-item"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        navigate("/profile");
                      }}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                      Trang Cá Nhân
                    </button>

                    <button
                      className="user-dropdown-item"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        navigate("/profile");
                      }}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M15 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9" />
                        <polyline points="15 3 21 3 21 9" />
                        <line x1="10" y1="14" x2="16" y2="14" />
                      </svg>
                      Lịch Sử Đặt Vé
                    </button>

                    <div className="user-dropdown-divider" />

                    <button
                      className="user-dropdown-item user-dropdown-item--danger"
                      role="menuitem"
                      onClick={handleLogout}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                      </svg>
                      Đăng Xuất
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* Not logged-in: login / signup buttons */
              <div className="auth-buttons">
                <button className="btn-login" onClick={() => navigate("/login")}>
                  Đăng Nhập
                </button>
                <button className="btn-signup" onClick={() => navigate("/login")}>
                  Đăng Ký
                </button>
              </div>
            )}

            {/* ── Hamburger (mobile) ── */}
            <button
              className={`hamburger-btn${mobileOpen ? " hamburger-btn--open" : ""}`}
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle mobile menu"
              aria-expanded={mobileOpen}
            >
              <span className="hamburger-line" />
              <span className="hamburger-line" />
              <span className="hamburger-line" />
            </button>
          </div>
        </div>
      </nav>

      {/* ─── Mobile Menu ──────────────────────────────────────────────────────── */}
      <div
        className={`mobile-overlay${mobileOpen ? " mobile-overlay--open" : ""}`}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />
      <div
        className={`mobile-menu${mobileOpen ? " mobile-menu--open" : ""}`}
        aria-label="Mobile navigation"
      >
        {/* Mobile search */}
        <div className="mobile-search-wrapper">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            className="mobile-search-input"
            type="text"
            placeholder="Tìm kiếm phim..."
            value={searchRaw}
            onChange={(e) => setSearchRaw(e.target.value)}
            onKeyDown={handleSearchKeyDown}
          />
        </div>

        {/* Mobile search results */}
        {debouncedQuery.trim() && searchResults.length > 0 && (
          <div className="mobile-search-results">
            {searchResults.slice(0, 4).map((movie) => (
              <button
                key={movie.id}
                className="search-result-item"
                onClick={() => {
                  setMobileOpen(false);
                  handleResultClick(movie);
                }}
              >
                <img src={movie.poster} alt={movie.title} className="search-result-poster" loading="lazy" />
                <div className="search-result-info">
                  <span className="search-result-title">{movie.title}</span>
                  <span className="search-result-meta">{movie.genre.slice(0, 2).join(" · ")}</span>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Mobile nav links */}
        <ul className="mobile-nav">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <NavLink
                to={link.href}
                end={link.href === "/"}
                className={({ isActive }) =>
                  `mobile-nav-link${isActive ? " mobile-nav-link--active" : ""}`
                }
              >
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>

        {/* Mobile auth */}
        <div className="mobile-auth">
          {isLoggedIn && user ? (
            <>
              <div className="mobile-user-info">
                <div className="user-avatar-btn" style={{ pointerEvents: "none" }}>{initials}</div>
                <div>
                  <p style={{ fontWeight: 600, color: "var(--text-primary)", fontSize: 14 }}>{user.name}</p>
                  <p style={{ color: "var(--text-muted)", fontSize: 12 }}>{user.email}</p>
                </div>
              </div>
              <button
                className="btn-login"
                style={{ flex: 1 }}
                onClick={() => { setMobileOpen(false); navigate("/profile"); }}
              >
                Trang Cá Nhân
              </button>
              <button
                className="btn-signup"
                style={{ flex: 1, background: "transparent", color: "var(--color-red)", borderColor: "var(--color-red)" }}
                onClick={() => { setMobileOpen(false); handleLogout(); }}
              >
                Đăng Xuất
              </button>
            </>
          ) : (
            <>
              <button className="btn-login" style={{ flex: 1 }} onClick={() => { setMobileOpen(false); navigate("/login"); }}>
                Đăng Nhập
              </button>
              <button className="btn-signup" style={{ flex: 1 }} onClick={() => { setMobileOpen(false); navigate("/login"); }}>
                Đăng Ký
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default Navbar;
