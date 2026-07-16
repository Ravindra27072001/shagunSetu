import { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Layout from '../components/Layout.jsx';

const SUCCESS_STORAGE_KEY = 'shagunsetu_guest_success';
const LAST_EVENT_KEY = 'shagunsetu_last_guest_event';

function formatInr(n) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);
}

function formatSide(side) {
  if (side === 'bride') return "Bride's side";
  if (side === 'groom') return "Groom's side";
  if (side === 'both') return 'Both sides';
  if (side === 'neutral') return '—';
  return side;
}

function readStoredSuccess() {
  try {
    const raw = sessionStorage.getItem(SUCCESS_STORAGE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p?.name) return null;
    const maxAge = 24 * 60 * 60 * 1000;
    if (p.savedAt && Date.now() - p.savedAt > maxAge) {
      sessionStorage.removeItem(SUCCESS_STORAGE_KEY);
      return null;
    }
    return p;
  } catch {
    return null;
  }
}

function lastGuestEventId() {
  try {
    return sessionStorage.getItem(LAST_EVENT_KEY) || '';
  } catch {
    return '';
  }
}

export default function Success() {
  const location = useLocation();

  const payload = useMemo(() => {
    if (location.state?.name) return location.state;
    return readStoredSuccess();
  }, [location.state]);

  /** Do not clear sessionStorage on unmount — a full page refresh would wipe the thank-you payload. Entries expire after 24h or are overwritten on the next payment. */

  if (!payload?.name) {
    const fallbackEvent = lastGuestEventId();
    return (
      <Layout variant="thankYou">
        <div className="card card-lift center-card animate-in">
          <h2 className="card-title" style={{ color: 'var(--gold-dark)' }}>
            Payment received
          </h2>
          <p className="muted-block">
            We couldn&apos;t show your full receipt (often happens if the page refreshed). If your payment went through, the
            family should still see it on their dashboard.
          </p>
          {fallbackEvent ? (
            <Link to={`/event/${fallbackEvent}`} className="btn btn-primary" style={{ marginTop: '1rem' }}>
              Back to invitation
            </Link>
          ) : (
            <p className="muted-block" style={{ marginTop: '1rem' }}>
              You can close this tab.
            </p>
          )}
        </div>
      </Layout>
    );
  }

  const eventId = payload.eventId;

  return (
    <Layout variant="thankYou">
      <div className="card card-lift center-card animate-in success-thankyou-card">
        <div className="success-icon" aria-hidden>
          ✦
        </div>
        <p className="hero-kicker" style={{ marginBottom: '0.35rem' }}>
          Payment successful
        </p>
        <h2 className="card-title" style={{ color: 'var(--gold-dark)', marginTop: 0 }}>
          Thank you for your shagun
        </h2>
        <p className="guest-name-line" style={{ marginTop: '0.5rem' }}>
          <strong>{payload.name}</strong>
        </p>
        <p className="amount-line">{formatInr(payload.amount)}</p>
        <p>
          <span className="badge">{formatSide(payload.side)}</span>
        </p>
        {payload.message ? (
          <p className="muted-block" style={{ fontStyle: 'italic' }}>
            “{payload.message}”
          </p>
        ) : null}
        <p className="muted-block" style={{ marginTop: '1rem' }}>
          Your blessing has been shared with the family. They can see your name and amount on their list.
        </p>
        <div className="cta-stack" style={{ marginTop: '1.5rem' }}>
          {eventId ? (
            <Link to={`/event/${eventId}`} className="btn btn-primary">
              Back to invitation
            </Link>
          ) : null}
        </div>
        <p className="muted-block" style={{ fontSize: '0.9rem', marginTop: '1.25rem', marginBottom: 0 }}>
          You can safely close this page when you&apos;re done.
        </p>
      </div>
    </Layout>
  );
}
