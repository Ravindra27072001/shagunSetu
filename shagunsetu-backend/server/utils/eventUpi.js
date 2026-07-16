/** Resolve collection mode: sideType (new) or eventSide (legacy). */
export function getSideType(event) {
  if (!event) return 'both';
  return event.sideType || event.eventSide || 'both';
}

/**
 * Normalize bride/groom VPAs from new fields or legacy single upiId.
 * @returns {{ bride: string, groom: string, sideType: string }}
 */
export function resolveUpiIds(event) {
  const sideType = getSideType(event);
  let bride = (event.upiBride && String(event.upiBride).trim()) || '';
  let groom = (event.upiGroom && String(event.upiGroom).trim()) || '';
  const legacy = (event.upiId && String(event.upiId).trim()) || '';

  if (!bride && !groom && legacy) {
    if (sideType === 'bride') bride = legacy;
    else if (sideType === 'groom') groom = legacy;
    else {
      bride = legacy;
      groom = legacy;
    }
  }

  return { bride, groom, sideType };
}

/** UPA used for a guest payment after they chose bride/groom (when event is both). */
export function getUpiForGuestPayment(event, guestSide) {
  const { bride, groom, sideType } = resolveUpiIds(event);
  if (sideType === 'bride') return bride;
  if (sideType === 'groom') return groom;
  if (guestSide === 'bride') return bride;
  if (guestSide === 'groom') return groom;
  return '';
}

export function isValidVpa(s) {
  return typeof s === 'string' && s.includes('@');
}
