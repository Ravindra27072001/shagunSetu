import { Link, useNavigate } from 'react-router-dom';
import { clearSession, getStoredUser, getToken } from '../utils/authStorage.js';

/**
 * @param {'default' | 'guest' | 'admin' | 'thankYou'} variant — thankYou = payment success (no host nav, title not linked to home)
 * @param {boolean} wide - wider layout for dashboards
 */
export default function Layout({ children, variant = 'default', wide = false }) {
  const navigate = useNavigate();
  const token = getToken();
  const user = getStoredUser();

  function signOut() {
    clearSession();
    navigate('/home');
  }

  const shellClass = wide ? 'app-shell app-shell-wide' : 'app-shell';
  const headerClass =
    variant === 'guest' || variant === 'thankYou'
      ? 'app-header app-header-sticky minimal'
      : 'app-header app-header-sticky';

  return (
    <div className="app-bg">
      <div className="app-bg-blob app-bg-blob-1" aria-hidden />
      <div className="app-bg-blob app-bg-blob-2" aria-hidden />
      <div className="app-bg-blob app-bg-blob-3" aria-hidden />
      <div className={shellClass}>
        <header className={headerClass}>
          <div className="brand-mark" aria-hidden>
            <span className="brand-icon">॥</span>
          </div>
          {variant === 'thankYou' ? (
            <div className="app-title-block">
              <h1 className="app-title">ShagunSetu</h1>
              <p className="app-tagline">Identity · Money · Emotion</p>
            </div>
          ) : (
            <>
              <Link to="/home" className="app-title-link">
                <h1 className="app-title">ShagunSetu</h1>
              </Link>
              <p className="app-tagline">Identity · Money · Emotion</p>
            </>
          )}

          {variant === 'guest' && (
            <nav className="nav-pills" aria-label="Guest">
              <Link to="/home" className="nav-pill">
                Home
              </Link>
            </nav>
          )}

          {variant === 'default' && (
            <nav className="nav-pills" aria-label="Main">
              <Link to="/home" className="nav-pill">
                Home
              </Link>
              {token && (
                <>
                  <Link to="/my-events" className="nav-pill">
                    My events
                  </Link>
                  <Link to="/create" className="nav-pill">
                    Create event
                  </Link>
                  {user?.role === 'admin' && (
                    <Link to="/admin" className="nav-pill">
                      Admin
                    </Link>
                  )}
                </>
              )}
              {!token ? (
                <Link to="/login" className="nav-pill">
                  Sign in
                </Link>
              ) : (
                <button type="button" className="nav-pill nav-pill-ghost" onClick={signOut}>
                  Sign out
                </button>
              )}
            </nav>
          )}

          {variant === 'admin' && (
            <nav className="nav-pills" aria-label="Admin">
              <Link to="/home" className="nav-pill">
                Home
              </Link>
              <Link to="/admin" className="nav-pill">
                Admin
              </Link>
              <button type="button" className="nav-pill nav-pill-ghost" onClick={signOut}>
                Sign out
              </button>
            </nav>
          )}
        </header>
        <main className="app-main">{children}</main>
      </div>
    </div>
  );
}
