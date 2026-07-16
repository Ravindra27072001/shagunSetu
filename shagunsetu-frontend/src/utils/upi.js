/** Reject web URLs / WhatsApp mistaken for a VPA (common mis-entry in forms). */
export function isValidUpiPayeeId(pa) {
  if (!pa || typeof pa !== 'string') return false;
  const s = pa.trim();
  if (s.length < 3) return false;
  const lower = s.toLowerCase();
  if (
    lower.includes('http://') ||
    lower.includes('https://') ||
    lower.includes('wa.me') ||
    lower.includes('whatsapp') ||
    lower.includes('://')
  ) {
    return false;
  }
  return s.includes('@');
}

/** Shared query string for NPCI-style UPI payment params (pa, pn, cu, tn, am). */
function buildUpiQuery({ pa, pn, tn, am }) {
  let q = `pa=${encodeURIComponent(pa)}&pn=${encodeURIComponent(pn || 'Payee')}&cu=INR`;
  if (tn) q += `&tn=${encodeURIComponent(tn)}`;
  if (am != null && am !== '' && Number(am) > 0) {
    q += `&am=${encodeURIComponent(String(Math.round(Number(am))))}`;
  }
  return q;
}

/** Standard Bharat QR / generic UPI (use for QR encoding). */
export function buildUpiPayUrl({ pa, pn, tn, am }) {
  if (!pa || !isValidUpiPayeeId(pa)) return '';
  const q = buildUpiQuery({ pa, pn, tn, am });
  return `upi://pay?${q}`;
}

/**
 * Per-app deep links so iOS/Android can open PhonePe / GPay / Paytm directly.
 * Generic `upi://` is often captured by WhatsApp on iOS — offer explicit apps first.
 * Schemes follow common India patterns; if an app is missing, the OS may no-op or store.
 */
export function buildAppPayOptions({ pa, pn, tn, am }) {
  if (!pa || !isValidUpiPayeeId(pa)) return [];
  const q = buildUpiQuery({ pa, pn, tn, am });

  const opts = [
    {
      id: 'phonepe',
      label: 'PhonePe',
      hint: 'Opens PhonePe',
      url: `phonepe://pay?${q}`,
    },
    {
      id: 'gpay',
      label: 'Google Pay',
      hint: 'Opens Google Pay',
      url: `tez://upi/pay?${q}`,
    },
    {
      id: 'paytm',
      label: 'Paytm',
      hint: 'Opens Paytm',
      url: `paytmmp://pay?${q}`,
    },
    {
      id: 'bhim',
      label: 'BHIM / other UPI',
      hint: 'Standard UPI link',
      url: `upi://pay?${q}`,
    },
  ];

  if (typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)) {
    opts.unshift({
      id: 'android-chooser',
      label: 'Choose UPI app',
      hint: 'Android system picker',
      url: `intent://upi/pay?${q}#Intent;scheme=upi;category=android.intent.category.DEFAULT;end`,
    });
  }

  return opts;
}

export function guestEventUrl(eventId) {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}/event/${eventId}`;
}

/** Which VPA to use for payment given event config and guest's chosen side. */
export function resolveGuestUpi(event, guestSide) {
  if (!event) return '';
  const st = event.sideType || event.eventSide || 'both';
  const bride = (event.upiBride || '').trim();
  const groom = (event.upiGroom || '').trim();
  const legacy = (event.upiId || '').trim();
  const pick = (v) => (isValidUpiPayeeId(v) ? v : '');
  const b = pick(bride);
  const g = pick(groom);
  const l = pick(legacy);
  if (st === 'bride') return b || l;
  if (st === 'groom') return g || l;
  if (guestSide === 'bride') return b || l;
  if (guestSide === 'groom') return g || l;
  return l;
}
