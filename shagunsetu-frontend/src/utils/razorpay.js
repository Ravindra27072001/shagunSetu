let loadingPromise;

/**
 * Loads Razorpay Checkout once; safe to call multiple times.
 * @returns {Promise<void>}
 */
export function loadRazorpayScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Razorpay runs in the browser only'));
  }
  if (window.Razorpay) return Promise.resolve();
  if (loadingPromise) return loadingPromise;
  loadingPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loadingPromise = undefined;
      reject(new Error('Could not load Razorpay Checkout'));
    };
    document.body.appendChild(script);
  });
  return loadingPromise;
}

/**
 * @param {object} opts
 * @param {string} opts.keyId
 * @param {string} opts.orderId
 * @param {number} opts.amount Amount in paise (from order)
 * @param {string} [opts.currency]
 * @param {string} opts.description
 * @param {string} [opts.prefillName]
 * @param {(response: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => void} opts.onSuccess
 * @param {() => void} [opts.onDismiss]
 */
export function openRazorpayCheckout(opts) {
  const {
    keyId,
    orderId,
    amount,
    currency = 'INR',
    description,
    prefillName,
    onSuccess,
    onDismiss,
  } = opts;

  const options = {
    key: keyId,
    amount,
    currency,
    name: 'ShagunSetu',
    description,
    order_id: orderId,
    prefill: prefillName ? { name: prefillName } : {},
    handler(response) {
      onSuccess(response);
    },
    modal: {
      ondismiss() {
        onDismiss?.();
      },
    },
    theme: { color: '#0f766e' },
  };

  const rzp = new window.Razorpay(options);
  rzp.open();
}
