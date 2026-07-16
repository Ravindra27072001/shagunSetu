import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout.jsx';
import { createRazorpayOrder, getEvent, verifyRazorpayPayment } from '../services/api.js';
import { loadRazorpayScript, openRazorpayCheckout } from '../utils/razorpay.js';

const BOTH_SIDES = [
  { value: 'bride', label: "Bride's side" },
  { value: 'groom', label: "Groom's side" },
];

export default function GuestPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestSide, setGuestSide] = useState('');
  const [guestMessage, setGuestMessage] = useState('');
  const [amount, setAmount] = useState('');
  const [step, setStep] = useState('details');
  const [submitError, setSubmitError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await getEvent(eventId);
        if (!cancelled) setEvent(res.event);
      } catch (err) {
        if (!cancelled) {
          const msg =
            err.response?.data?.message ||
            (err.code === 'ERR_NETWORK'
              ? 'We could not open this page. Check your internet and try again.'
              : null) ||
            err.message ||
            'This invitation could not be opened.';
          setLoadError(msg);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  useEffect(() => {
    if (!eventId) return;
    try {
      sessionStorage.setItem('shagunsetu_last_guest_event', eventId);
    } catch (_) {}
  }, [eventId]);

  const sideType = event ? event.sideType || event.eventSide || 'both' : 'both';

  useEffect(() => {
    if (!event) return;
    const st = event.sideType || event.eventSide || 'both';
    if (st === 'bride') setGuestSide('bride');
    else if (st === 'groom') setGuestSide('groom');
    else setGuestSide('');
  }, [event]);

  function proceedToPay() {
    setSubmitError('');
    if (!guestName.trim()) {
      setSubmitError('Please enter your name.');
      return;
    }
    if (sideType === 'both') {
      if (guestSide !== 'bride' && guestSide !== 'groom') {
        setSubmitError('Please choose bride or groom side.');
        return;
      }
    }
    const n = Number(amount);
    if (!Number.isFinite(n) || n < 1) {
      setSubmitError('Enter the gift amount (minimum ₹1) to continue.');
      return;
    }
    setStep('pay');
  }

  async function handleRazorpayPay() {
    setSubmitError('');
    const n = Number(amount);
    if (!Number.isFinite(n) || n < 1) {
      setSubmitError('Enter the amount (minimum ₹1).');
      return;
    }

    setLoading(true);
    try {
      await loadRazorpayScript();
      const order = await createRazorpayOrder({
        eventId,
        guestName: guestName.trim(),
        guestSide,
        guestMessage,
        amount: Math.round(n),
      });

      openRazorpayCheckout({
        keyId: order.keyId,
        orderId: order.orderId,
        amount: order.amount,
        currency: order.currency,
        description: `${order.eventName || 'Gift'} — Shagun`,
        prefillName: guestName.trim(),
        async onSuccess(response) {
          try {
            setLoading(true);
            const { transaction } = await verifyRazorpayPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            const successPayload = {
              name: transaction.guestName,
              amount: transaction.amount,
              side: transaction.guestSide,
              message: transaction.guestMessage,
              eventId,
            };
            try {
              sessionStorage.setItem(
                'shagunsetu_guest_success',
                JSON.stringify({ ...successPayload, savedAt: Date.now() })
              );
            } catch (_) {}
            navigate('/success', { state: successPayload, replace: true });
          } catch (err) {
            setSubmitError(err.response?.data?.message || 'Payment verification failed. Contact the host if money was debited.');
          } finally {
            setLoading(false);
          }
        },
        onDismiss() {
          setLoading(false);
        },
      });
    } catch (err) {
      setSubmitError(
        err.response?.data?.message ||
          err.message ||
          'Could not start payment. Please try again in a moment.'
      );
    } finally {
      setLoading(false);
    }
  }

  if (loadError) {
    return (
      <Layout variant="guest">
        <div className="card card-lift animate-in">
          <p className="muted-block">{loadError}</p>
          <Link to="/home" className="text-link">
            ← Back
          </Link>
        </div>
      </Layout>
    );
  }

  if (!event) {
    return (
      <Layout variant="guest">
        <div className="card card-lift animate-in">
          <div className="skeleton-line skeleton-title" />
          <div className="skeleton-line" />
        </div>
      </Layout>
    );
  }

  const dateStr = new Date(event.eventDate).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <Layout variant="guest">
      <div className="card card-lift center-card animate-in">
        <h2 className="card-title">{event.eventName}</h2>
        <p className="muted-block" style={{ marginTop: 0 }}>
          {dateStr}
        </p>
      </div>

      {step === 'details' && (
        <div className="card card-lift animate-in delay-1">
          <h3 className="section-heading">Your details</h3>
          <label className="label" htmlFor="guestName">
            Your name
          </label>
          <input
            id="guestName"
            className="input"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            required
          />

          {sideType === 'both' && (
            <>
              <label className="label" htmlFor="guestSide">
                Your side <span className="req-star">*</span>
              </label>
              <select id="guestSide" className="select" value={guestSide} onChange={(e) => setGuestSide(e.target.value)}>
                <option value="">Select side</option>
                {BOTH_SIDES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </>
          )}

          {sideType === 'bride' && (
            <p className="muted-block">
              <span className="badge">Bride side</span> — your gift will show with the bride&apos;s family.
            </p>
          )}
          {sideType === 'groom' && (
            <p className="muted-block">
              <span className="badge">Groom side</span> — your gift will show with the groom&apos;s family.
            </p>
          )}

          <label className="label" htmlFor="guestMessage">
            Message (optional)
          </label>
          <textarea
            id="guestMessage"
            className="textarea"
            value={guestMessage}
            onChange={(e) => setGuestMessage(e.target.value)}
            placeholder="Warm wishes"
          />
          <label className="label" htmlFor="amount">
            Gift amount (₹) <span className="req-star">*</span>
          </label>
          <input
            id="amount"
            className="input"
            type="number"
            min="1"
            step="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 501"
          />
          {submitError && <p className="error-msg">{submitError}</p>}
          <button type="button" className="btn btn-primary" onClick={proceedToPay}>
            Continue
          </button>
        </div>
      )}

      {step === 'pay' && (
        <div className="card card-lift animate-in delay-1">
          <h3 className="section-heading">Pay</h3>
          <p className="muted-block" style={{ marginBottom: '1rem' }}>
            You can use UPI, card, or netbanking in the next screen — pick what you use every day.
          </p>

          <div className="success-banner" style={{ marginBottom: '1rem' }}>
            <p style={{ margin: 0 }}>
              <strong>₹{Number(amount) || '—'}</strong>
            </p>
            <p style={{ margin: '0.75rem 0 0' }} className="muted-block">
              Tap below when you&apos;re ready.
            </p>
          </div>

          {submitError && <p className="error-msg">{submitError}</p>}
          <button type="button" className="btn btn-primary" onClick={handleRazorpayPay} disabled={loading}>
            {loading ? 'Opening…' : 'Pay now'}
          </button>
          <button type="button" className="btn btn-secondary btn-stack" onClick={() => setStep('details')} disabled={loading}>
            Change details
          </button>
        </div>
      )}
    </Layout>
  );
}
