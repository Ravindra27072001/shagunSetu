import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout.jsx';
import { createEvent } from '../services/api.js';

function validateUpi(upi) {
  return typeof upi === 'string' && upi.includes('@');
}

const SIDE_TYPES = [
  { value: 'bride', label: 'Bride side only' },
  { value: 'groom', label: 'Groom side only' },
  { value: 'both', label: 'Both families (separate UPIs)' },
];

export default function CreateEvent() {
  const navigate = useNavigate();
  const [eventName, setEventName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [sideType, setSideType] = useState('both');
  const [upiBride, setUpiBride] = useState('');
  const [upiGroom, setUpiGroom] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (sideType === 'both') {
      if (!validateUpi(upiBride) || !validateUpi(upiGroom)) {
        setError('Both bride and groom UPI IDs are required (must include @).');
        return;
      }
    } else if (sideType === 'bride') {
      if (!validateUpi(upiBride)) {
        setError('Bride UPI ID must include @');
        return;
      }
    } else if (sideType === 'groom') {
      if (!validateUpi(upiGroom)) {
        setError('Groom UPI ID must include @');
        return;
      }
    }

    setLoading(true);
    try {
      const { event } = await createEvent({
        eventName,
        eventDate,
        sideType,
        upiBride: sideType === 'groom' ? '' : upiBride,
        upiGroom: sideType === 'bride' ? '' : upiGroom,
      });
      navigate(`/dashboard/${event.id}`, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create event');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout wide={false}>
      <section className="hero-block animate-in">
        <p className="hero-kicker">New celebration</p>
        <h2 className="hero-heading">Create an event</h2>
        <p className="hero-lead">
          Choose whether you collect on one side or both. For both, you will use two UPI IDs so collections
          stay clearly separated.
        </p>
      </section>

      <div className="card card-lift animate-in delay-1">
        <h2 className="card-title">Event details</h2>
        <form onSubmit={handleSubmit}>
          <label className="label" htmlFor="eventName">
            Event name
          </label>
          <input
            id="eventName"
            className="input"
            value={eventName}
            onChange={(e) => setEventName(e.target.value)}
            placeholder="e.g. Priya & Rahul"
            required
          />
          <label className="label" htmlFor="eventDate">
            Event date
          </label>
          <input
            id="eventDate"
            className="input"
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            required
          />

          <label className="label" htmlFor="sideType">
            Collection
          </label>
          <select id="sideType" className="select" value={sideType} onChange={(e) => setSideType(e.target.value)}>
            {SIDE_TYPES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          {(sideType === 'bride' || sideType === 'both') && (
            <>
              <label className="label" htmlFor="upiBride">
                Bride UPI (VPA)
              </label>
              <input
                id="upiBride"
                className="input"
                value={upiBride}
                onChange={(e) => setUpiBride(e.target.value)}
                placeholder="bride.family@upi"
                required={sideType === 'bride' || sideType === 'both'}
              />
            </>
          )}

          {(sideType === 'groom' || sideType === 'both') && (
            <>
              <label className="label" htmlFor="upiGroom">
                Groom UPI (VPA)
              </label>
              <input
                id="upiGroom"
                className="input"
                value={upiGroom}
                onChange={(e) => setUpiGroom(e.target.value)}
                placeholder="groom.family@upi"
                required={sideType === 'groom' || sideType === 'both'}
              />
            </>
          )}

          {error && <p className="error-msg">{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Creating…' : 'Create event'}
          </button>
        </form>
        <p className="muted-block" style={{ marginBottom: 0 }}>
          <Link to="/my-events" className="text-link">
            ← My events
          </Link>
        </p>
      </div>
    </Layout>
  );
}
