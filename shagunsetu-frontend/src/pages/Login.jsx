import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout.jsx';
import { loginRequest } from '../services/api.js';
import { setSession } from '../utils/authStorage.js';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/home';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { token, user } = await loginRequest({ email, password });
      setSession(token, user);
      if (user.role === 'admin' && from.startsWith('/admin')) {
        navigate('/admin', { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not sign in');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout variant="guest">
      <div className="card card-lift animate-in">
        <h2 className="card-title">Sign in</h2>
        <p className="muted-block" style={{ marginTop: 0 }}>
          Hosts and admins use email and password. Guests never need an account.
        </p>
        <form onSubmit={handleSubmit}>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            className="input"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            className="input"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && <p className="error-msg">{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="muted-block" style={{ marginBottom: 0 }}>
          New host?{' '}
          <Link to="/register" className="text-link">
            Create an account
          </Link>
        </p>
      </div>
    </Layout>
  );
}
