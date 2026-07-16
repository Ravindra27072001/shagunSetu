import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout.jsx';
import { register } from '../services/api.js';
import { setSession } from '../utils/authStorage.js';

export default function Register() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { token, user } = await register({ email, password });
      setSession(token, user);
      navigate('/my-events', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not register');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout variant="guest">
      <div className="card card-lift animate-in">
        <h2 className="card-title">Create host account</h2>
        <p className="muted-block" style={{ marginTop: 0 }}>
          Register once to create events and open your dashboard.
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
            Password (min 6 characters)
          </label>
          <input
            id="password"
            className="input"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />
          {error && <p className="error-msg">{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Creating…' : 'Register'}
          </button>
        </form>
        <p className="muted-block" style={{ marginBottom: 0 }}>
          Already have an account?{' '}
          <Link to="/login" className="text-link">
            Sign in
          </Link>
        </p>
      </div>
    </Layout>
  );
}
