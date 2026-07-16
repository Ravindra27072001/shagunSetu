import { Link } from 'react-router-dom';
import Layout from '../components/Layout.jsx';
import { getStoredUser, getToken } from '../utils/authStorage.js';

export default function Home() {
  const token = getToken();
  const user = getStoredUser();

  return (
    <Layout wide={false}>
      <section className="hero-block animate-in">
        <p className="hero-kicker">For hosts & families</p>
        <h2 className="hero-heading">ShagunSetu — digital wedding gifts</h2>
        <p className="hero-lead">
          Share one link and QR. Guests pay via UPI; you track blessings, sides, and totals
          beautifully — no payment gateway, money stays on your UPI.
        </p>
      </section>

      <div className="card card-lift animate-in delay-1">
        <h2 className="card-title">Get started</h2>
        <div className="cta-stack">
          {!token ? (
            <>
              <Link to="/register" className="btn btn-primary">
                Register as host
              </Link>
              <Link to="/login" className="btn btn-secondary">
                Sign in
              </Link>
            </>
          ) : (
            <>
              <Link to="/my-events" className="btn btn-primary">
                My events
              </Link>
              <Link to="/create" className="btn btn-secondary">
                Create event
              </Link>
              <p className="muted-block" style={{ marginBottom: 0 }}>
                Signed in as <strong>{user?.email}</strong>
              </p>
            </>
          )}
          {user?.role === 'admin' && (
            <Link to="/admin" className="btn btn-secondary">
              Admin panel
            </Link>
          )}
        </div>
      </div>
    </Layout>
  );
}
