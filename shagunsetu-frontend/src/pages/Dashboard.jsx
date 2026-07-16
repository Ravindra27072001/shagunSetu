import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import Layout from '../components/Layout.jsx';
import QRCard from '../components/QRCard.jsx';
import TransactionTable from '../components/TransactionTable.jsx';
import { getTransactions, inviteFamilyAccess } from '../services/api.js';
import { buildUpiPayUrl, guestEventUrl } from '../utils/upi.js';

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

export default function Dashboard() {
  const { eventId } = useParams();
  const { pathname } = useLocation();
  const isAdminView = pathname.startsWith('/admin/event/');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteSide, setInviteSide] = useState('bride');
  const [inviteLink, setInviteLink] = useState('');
  const [inviteErr, setInviteErr] = useState('');
  const [inviteLoading, setInviteLoading] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await getTransactions(eventId);
      setData(res);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load dashboard');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [load]);

  const event = data?.event;
  const st = event?.sideType || event?.eventSide || 'both';
  const guestLink = useMemo(() => guestEventUrl(eventId), [eventId]);

  const brideUpiUrl = useMemo(() => {
    if (!event?.upiBride?.trim()) return '';
    return buildUpiPayUrl({
      pa: event.upiBride.trim(),
      pn: event.eventName || 'Shagun',
      tn: `Shagun — ${event.eventName || ''}`.trim(),
    });
  }, [event]);

  const groomUpiUrl = useMemo(() => {
    if (!event?.upiGroom?.trim()) return '';
    return buildUpiPayUrl({
      pa: event.upiGroom.trim(),
      pn: event.eventName || 'Shagun',
      tn: `Shagun — ${event.eventName || ''}`.trim(),
    });
  }, [event]);

  const legacyUpiUrl = useMemo(() => {
    if (!event?.upiId?.trim()) return '';
    return buildUpiPayUrl({
      pa: event.upiId.trim(),
      pn: event.eventName || 'Shagun',
      tn: `Shagun — ${event.eventName || ''}`.trim(),
    });
  }, [event]);

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      console.error(e);
    }
  }

  async function handleInvite(e) {
    e.preventDefault();
    setInviteErr('');
    setInviteLink('');
    if (!inviteEmail.trim()) {
      setInviteErr('Enter an email address.');
      return;
    }
    setInviteLoading(true);
    try {
      const res = await inviteFamilyAccess({
        eventId,
        email: inviteEmail.trim(),
        side: inviteSide,
      });
      const path = res.viewPath || `/view/${res.token}`;
      const full = `${window.location.origin}${path.startsWith('/') ? path : `/${path}`}`;
      setInviteLink(full);
    } catch (err) {
      setInviteErr(err.response?.data?.message || 'Could not create invite');
    } finally {
      setInviteLoading(false);
    }
  }

  function exportCsv() {
    if (!data?.transactions?.length) return;
    const headers = ['Name', 'Amount', 'Side', 'Message', 'Time'];
    const rows = data.transactions.map((t) => [
      `"${(t.guestName || '').replace(/"/g, '""')}"`,
      t.amount,
      t.guestSide,
      `"${(t.guestMessage || '').replace(/"/g, '""')}"`,
      new Date(t.createdAt).toISOString(),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shagunsetu-${eventId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const waShare = useMemo(() => {
    const text = `You are invited — send shagun: ${guestLink}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }, [guestLink]);

  const waInvite = inviteLink
    ? `https://wa.me/?text=${encodeURIComponent(`View our collection: ${inviteLink}`)}`
    : '';

  if (loading && !data) {
    return (
      <Layout variant={isAdminView ? 'admin' : 'default'} wide>
        <div className="card card-lift skeleton-card animate-in">
          <div className="skeleton-line skeleton-title" />
          <div className="skeleton-grid">
            <div className="skeleton-stat" />
            <div className="skeleton-stat" />
            <div className="skeleton-stat" />
            <div className="skeleton-stat" />
          </div>
          <div className="skeleton-line" />
        </div>
      </Layout>
    );
  }

  const showDualQr = st === 'both' && (brideUpiUrl || groomUpiUrl);
  const showBrideOnly = st === 'bride' && (brideUpiUrl || legacyUpiUrl);
  const showGroomOnly = st === 'groom' && (groomUpiUrl || legacyUpiUrl);

  return (
    <Layout variant={isAdminView ? 'admin' : 'default'} wide>
      <div className="dash-layout animate-in">
        <div className="dash-toolbar">
          {isAdminView ? (
            <Link to="/admin" className="text-link">
              ← Admin home
            </Link>
          ) : (
            <Link to="/my-events" className="text-link">
              ← My events
            </Link>
          )}
        </div>

        {error && <p className="error-msg">{error}</p>}

        {event && (
          <>
            <section className="card card-lift event-info-card">
              <h2 className="card-title">{event.eventName}</h2>
              <div className="event-info-grid">
                <div>
                  <span className="info-label">Date</span>
                  <p className="info-value">{formatDate(event.eventDate)}</p>
                </div>
                <div>
                  <span className="info-label">Collection</span>
                  <p className="info-value">{st === 'both' ? 'Bride + Groom' : st === 'bride' ? 'Bride only' : 'Groom only'}</p>
                </div>
                {st === 'bride' || st === 'both' ? (
                  <div>
                    <span className="info-label">Bride UPI</span>
                    <p className="info-value info-mono">{event.upiBride || event.upiId || '—'}</p>
                  </div>
                ) : null}
                {st === 'groom' || st === 'both' ? (
                  <div>
                    <span className="info-label">Groom UPI</span>
                    <p className="info-value info-mono">{event.upiGroom || event.upiId || '—'}</p>
                  </div>
                ) : null}
              </div>
            </section>

            <section className="card card-lift qr-section">
              <h3 className="section-heading">Payment QR (UPI)</h3>
              <p className="muted-block">Regenerated from your saved VPAs — always available here.</p>

              {showDualQr && (
                <div className="qr-dual-grid">
                  {brideUpiUrl ? (
                    <QRCard title="Bride side" value={brideUpiUrl} size={220} downloadFileName={`shagun-bride-${eventId}.png`} />
                  ) : null}
                  {groomUpiUrl ? (
                    <QRCard title="Groom side" value={groomUpiUrl} size={220} downloadFileName={`shagun-groom-${eventId}.png`} />
                  ) : null}
                </div>
              )}

              {showBrideOnly && (
                <QRCard
                  title="Bride collection"
                  value={brideUpiUrl || legacyUpiUrl}
                  size={240}
                  downloadFileName={`shagun-bride-${eventId}.png`}
                />
              )}

              {showGroomOnly && (
                <QRCard
                  title="Groom collection"
                  value={groomUpiUrl || legacyUpiUrl}
                  size={240}
                  downloadFileName={`shagun-groom-${eventId}.png`}
                />
              )}

              {!showDualQr && !showBrideOnly && !showGroomOnly && legacyUpiUrl && (
                <QRCard title="UPI" value={legacyUpiUrl} size={240} downloadFileName={`shagun-upi-${eventId}.png`} />
              )}

              <h3 className="section-heading section-heading-spaced">Guest link QR</h3>
              <p className="muted-block">Opens the guest page to record name, side (when applicable), and confirmation.</p>
              <QRCard title="Guest page" value={guestLink} size={200} downloadFileName={`shagunsetu-guest-${eventId}.png`} />

              <div className="link-actions">
                <span className="link-box">{guestLink}</span>
                <div className="btn-row">
                  <button type="button" className="btn btn-secondary btn-inline" onClick={() => copyText(guestLink)}>
                    Copy link
                  </button>
                  <a className="btn btn-secondary btn-inline" href={waShare} target="_blank" rel="noreferrer">
                    Share on WhatsApp
                  </a>
                </div>
              </div>
            </section>

            {!isAdminView && st === 'both' && (
              <section className="card card-lift share-access-card">
                <h3 className="section-heading">Share access (family)</h3>
                <p className="muted-block">
                  Invite bride or groom family to a read-only dashboard with only their side&apos;s totals and QR.
                </p>
                <form className="share-access-form" onSubmit={handleInvite}>
                  <label className="label" htmlFor="inviteEmail">
                    Email
                  </label>
                  <input
                    id="inviteEmail"
                    className="input"
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="family@email.com"
                  />
                  <label className="label" htmlFor="inviteSide">
                    Side
                  </label>
                  <select id="inviteSide" className="select" value={inviteSide} onChange={(e) => setInviteSide(e.target.value)}>
                    <option value="bride">Bride family</option>
                    <option value="groom">Groom family</option>
                  </select>
                  {inviteErr && <p className="error-msg">{inviteErr}</p>}
                  <button type="submit" className="btn btn-primary" disabled={inviteLoading}>
                    {inviteLoading ? 'Generating…' : 'Generate access link'}
                  </button>
                </form>
                {inviteLink && (
                  <div className="link-actions" style={{ marginTop: '1rem' }}>
                    <span className="link-box">{inviteLink}</span>
                    <div className="btn-row">
                      <button type="button" className="btn btn-secondary btn-inline" onClick={() => copyText(inviteLink)}>
                        Copy link
                      </button>
                      <a className="btn btn-secondary btn-inline" href={waInvite} target="_blank" rel="noreferrer">
                        WhatsApp
                      </a>
                    </div>
                  </div>
                )}
              </section>
            )}

            <section className="card card-lift">
              <h3 className="section-heading">Live collection</h3>
              <div className="stats-grid">
                <div className="stat stat-pop">
                  <div className="stat-value">{formatInr(data.summary.totalAmount)}</div>
                  <div className="stat-label">Total</div>
                </div>
                <div className="stat stat-pop">
                  <div className="stat-value">{data.summary.totalGuests}</div>
                  <div className="stat-label">Guests</div>
                </div>
                <div className="stat stat-pop">
                  <div className="stat-value">{formatInr(data.summary.brideTotal)}</div>
                  <div className="stat-label">Bride side</div>
                </div>
                <div className="stat stat-pop">
                  <div className="stat-value">{formatInr(data.summary.groomTotal)}</div>
                  <div className="stat-label">Groom side</div>
                </div>
              </div>
            </section>

            <section className="card card-lift">
              <div className="section-head-row">
                <h3 className="section-heading" style={{ marginBottom: 0 }}>
                  Transactions
                </h3>
                <button type="button" className="btn btn-ghost btn-inline-sm" onClick={exportCsv} disabled={!data.transactions?.length}>
                  Export CSV
                </button>
              </div>
              <TransactionTable transactions={data.transactions} />
            </section>
          </>
        )}
      </div>
    </Layout>
  );
}
