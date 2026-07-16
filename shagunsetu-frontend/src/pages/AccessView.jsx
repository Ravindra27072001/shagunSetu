import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Layout from '../components/Layout.jsx';
import QRCard from '../components/QRCard.jsx';
import TransactionTable from '../components/TransactionTable.jsx';
import { getAccessDashboard } from '../services/api.js';
import { buildUpiPayUrl } from '../utils/upi.js';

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

export default function AccessView() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await getAccessDashboard(token);
      setData(res);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Access denied');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [load]);

  const event = data?.event;
  const side = data?.access?.side;

  const upiUrl = useMemo(() => {
    if (!event) return '';
    const pa = (event.upiBride || event.upiGroom || event.upiId || '').trim();
    if (!pa) return '';
    return buildUpiPayUrl({
      pa,
      pn: event.eventName || 'Shagun',
      tn: `Shagun — ${event.eventName || ''}`.trim(),
    });
  }, [event]);

  if (loading && !data) {
    return (
      <Layout variant="guest" wide>
        <div className="card card-lift skeleton-card animate-in">
          <div className="skeleton-line skeleton-title" />
          <div className="skeleton-grid">
            <div className="skeleton-stat" />
            <div className="skeleton-stat" />
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !data || !event) {
    return (
      <Layout variant="guest" wide>
        <div className="card card-lift animate-in">
          <h2 className="card-title">Access denied</h2>
          <p className="muted-block">{error || 'This link is invalid or has been revoked.'}</p>
          <Link to="/home" className="text-link">
            ← Home
          </Link>
        </div>
      </Layout>
    );
  }

  const label = side === 'bride' ? 'Bride side' : 'Groom side';

  return (
    <Layout variant="guest" wide>
      <div className="dash-layout animate-in">
        <p className="muted-block" style={{ marginBottom: 0 }}>
          Shared view · <strong>{label}</strong> · {data.access?.email}
        </p>

        <section className="card card-lift event-info-card">
          <h2 className="card-title">{event.eventName}</h2>
          <p className="muted-block" style={{ marginTop: 0 }}>
            {formatDate(event.eventDate)}
          </p>
        </section>

        <section className="card card-lift qr-section">
          <h3 className="section-heading">Payment QR ({label})</h3>
          {upiUrl ? (
            <QRCard title={`Scan to pay — ${label}`} value={upiUrl} size={240} downloadFileName={`shagun-${side}-qr.png`} />
          ) : (
            <p className="muted-block">UPI not configured.</p>
          )}
        </section>

        <section className="card card-lift">
          <h3 className="section-heading">Collection ({label})</h3>
          <div className="stats-grid stats-grid-2">
            <div className="stat stat-pop">
              <div className="stat-value">{formatInr(data.summary.totalAmount)}</div>
              <div className="stat-label">Total</div>
            </div>
            <div className="stat stat-pop">
              <div className="stat-value">{data.summary.totalGuests}</div>
              <div className="stat-label">Guests</div>
            </div>
          </div>
        </section>

        <section className="card card-lift">
          <h3 className="section-heading">Transactions</h3>
          <TransactionTable transactions={data.transactions} />
        </section>
      </div>
    </Layout>
  );
}
