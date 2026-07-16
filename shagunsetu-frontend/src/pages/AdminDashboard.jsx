import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EventCard from '../components/EventCard.jsx';
import Layout from '../components/Layout.jsx';
import { deleteEvent, listEventsAdmin } from '../services/api.js';

function formatInr(n) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await listEventsAdmin();
      setData(res);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load admin data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const eventList = data?.events || [];
  const stats = data?.stats;

  async function handleDelete(id, name) {
    if (!window.confirm(`Delete event "${name}" and all its transactions?`)) return;
    try {
      await deleteEvent(id);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed');
    }
  }

  return (
    <Layout variant="admin" wide>
      <div className="animate-in">
        <div className="dash-toolbar">
          <Link to="/home" className="text-link">
            ← Home
          </Link>
        </div>
        <h2 className="card-title" style={{ marginBottom: '1rem' }}>
          Admin dashboard
        </h2>
        {error && <p className="error-msg">{error}</p>}

        {loading && !data ? (
          <div className="card card-lift skeleton-card">
            <div className="skeleton-line skeleton-title" />
            <div className="skeleton-grid">
              <div className="skeleton-stat" />
              <div className="skeleton-stat" />
              <div className="skeleton-stat" />
            </div>
          </div>
        ) : (
          <>
            <section className="card card-lift admin-stats">
              <div className="stats-grid stats-grid-3">
                <div className="stat stat-pop">
                  <div className="stat-value">{stats?.totalEvents ?? 0}</div>
                  <div className="stat-label">Total events</div>
                </div>
                <div className="stat stat-pop">
                  <div className="stat-value">{formatInr(stats?.totalMoney ?? 0)}</div>
                  <div className="stat-label">Money collected</div>
                </div>
                <div className="stat stat-pop">
                  <div className="stat-value">{stats?.totalUsers ?? 0}</div>
                  <div className="stat-label">Host accounts</div>
                </div>
              </div>
            </section>

            <section className="card card-lift">
              <h3 className="section-heading">All events</h3>
              <div className="admin-cards-mobile">
                {eventList.map((ev) => (
                  <div key={ev.id} className="admin-card-wrap">
                    <EventCard ev={ev} admin />
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs danger admin-card-delete"
                      onClick={() => handleDelete(ev.id, ev.eventName)}
                    >
                      Delete event
                    </button>
                  </div>
                ))}
              </div>
              <div className="admin-table-wrap admin-table-desktop">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Event</th>
                      <th>Host</th>
                      <th>Side</th>
                      <th>Collection</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {eventList.map((ev) => (
                      <tr key={ev.id}>
                        <td>
                          <strong>{ev.eventName}</strong>
                        </td>
                        <td className="admin-table-email">{ev.hostEmail}</td>
                        <td>
                          <span className="badge">{ev.sideType || '—'}</span>
                        </td>
                        <td>{formatInr(ev.totalCollection || 0)}</td>
                        <td>
                          {new Date(ev.eventDate).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                        <td>
                          <span className={`status-pill status-${ev.status || 'active'}`}>{ev.status}</span>
                        </td>
                        <td className="admin-actions">
                          <Link to={`/admin/event/${ev.id}`} className="btn btn-secondary btn-xs">
                            View
                          </Link>
                          <button type="button" className="btn btn-ghost btn-xs danger" onClick={() => handleDelete(ev.id, ev.eventName)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {eventList.length === 0 && <p className="muted-block">No events yet.</p>}
            </section>
          </>
        )}
      </div>
    </Layout>
  );
}
