import { Link } from 'react-router-dom';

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
    month: 'short',
    year: 'numeric',
  });
}

export default function EventCard({ ev, admin }) {
  return (
    <article className="event-card">
      <div className="event-card-head">
        <h3 className="event-card-title">{ev.eventName}</h3>
        <div className="event-card-badges">
          {ev.sideType ? <span className="badge">{ev.sideType}</span> : null}
          <span className={`status-pill status-${ev.status || 'active'}`}>{ev.status || 'active'}</span>
        </div>
      </div>
      <p className="event-card-meta">
        <span className="event-card-email">{ev.hostEmail}</span>
      </p>
      <div className="event-card-stats">
        <span>{formatInr(ev.totalCollection || 0)} collected</span>
        <span>{formatDate(ev.eventDate)}</span>
      </div>
      <div className="event-card-actions">
        <Link to={admin ? `/admin/event/${ev.id}` : `/dashboard/${ev.id}`} className="btn btn-primary btn-sm">
          View
        </Link>
      </div>
    </article>
  );
}
