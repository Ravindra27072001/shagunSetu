import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout.jsx';
import { fetchMyEvents } from '../services/api.js';

function formatInr(n) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

const SIDE_LABEL = { bride: 'Bride', groom: 'Groom', both: 'Both sides' };

export default function MyEvents() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await fetchMyEvents();
      setData(res);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const events = data?.events || [];

  return (
    <Layout wide>
      <div className="animate-in">
        <div className="dash-toolbar">
          <Link to="/home" className="text-link">
            ← Home
          </Link>
        </div>
        <section className="hero-block">
          <p className="hero-kicker">Host</p>
          <h2 className="hero-heading">My events</h2>
          <p className="hero-lead">Open any celebration to see QR codes, totals, and guest gifts.</p>
        </section>

        {error && <p className="error-msg">{error}</p>}

        {loading ? (
          <div className="card card-lift skeleton-card">
            <div className="skeleton-line skeleton-title" />
            <div className="skeleton-line" />
          </div>
        ) : events.length === 0 ? (
          <div className="card card-lift">
            <p className="muted-block">You have no events yet.</p>
            <Link to="/create" className="btn btn-primary">
              Create your first event
            </Link>
          </div>
        ) : (
          <div className="my-events-grid">
            {events.map((ev) => (
              <article key={ev.id} className="card card-lift my-event-card">
                <div className="my-event-card-head">
                  <h3 className="my-event-title">{ev.eventName || ev.name}</h3>
                  <span className="badge">{SIDE_LABEL[ev.sideType] || ev.sideType || '—'}</span>
                </div>
                <p className="my-event-date">{formatDate(ev.eventDate || ev.date)}</p>
                <p className="my-event-total">{formatInr(ev.totalCollection || 0)} total</p>
                <Link to={`/dashboard/${ev.id}`} className="btn btn-primary">
                  Open dashboard
                </Link>
              </article>
            ))}
          </div>
        )}

        <div className="card card-lift" style={{ marginTop: '1rem' }}>
          <Link to="/create" className="btn btn-secondary">
            + New event
          </Link>
        </div>
      </div>
    </Layout>
  );
}
