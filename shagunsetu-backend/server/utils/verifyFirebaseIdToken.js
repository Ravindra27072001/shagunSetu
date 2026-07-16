import { createRemoteJWKSet, jwtVerify } from 'jose';

/**
 * Verify Firebase Auth ID tokens using Google's public JWKS (no service account).
 * @see https://firebase.google.com/docs/auth/admin/verify-id-tokens#verify_id_tokens_using_a_third-party_jwt_library
 */
const JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

export async function verifyFirebaseIdToken(idToken, projectId) {
  if (!projectId || typeof projectId !== 'string') {
    throw new Error('FIREBASE_PROJECT_ID is required');
  }
  const { payload } = await jwtVerify(idToken, JWKS, {
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
  });
  return payload;
}
