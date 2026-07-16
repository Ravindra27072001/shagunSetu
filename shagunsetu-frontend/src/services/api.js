import axios from 'axios';
import { clearSession, getToken } from '../utils/authStorage.js';

/**
 * If VITE_API_URL points at localhost but the page is opened from another device (e.g. ngrok),
 * requests would hit *that device's* localhost — wrong. Use same-origin /api so Vite's proxy
 * reaches your machine's API.
 */
function resolveApiBaseUrl() {
  const fromEnv = (import.meta.env.VITE_API_URL || '').trim();
  if (!fromEnv) return '';

  if (typeof window === 'undefined') return fromEnv;

  const apiIsLoopback =
    fromEnv.includes('localhost') ||
    fromEnv.includes('127.0.0.1') ||
    fromEnv.startsWith('http://0.0.0.0');

  const pageHost = window.location.hostname;
  const pageIsLoopback = pageHost === 'localhost' || pageHost === '127.0.0.1';

  if (apiIsLoopback && !pageIsLoopback) {
    return '';
  }

  return fromEnv;
}

export const api = axios.create({
  baseURL: resolveApiBaseUrl() || undefined,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const t = getToken();
  if (t) {
    config.headers.Authorization = `Bearer ${t}`;
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    const reqUrl = err.config?.url || '';
    const isFamilyAccess = reqUrl.includes('/api/access/');
    if (err.response?.status === 401 && getToken() && !isFamilyAccess) {
      clearSession();
    }
    return Promise.reject(err);
  }
);

export async function register(payload) {
  const { data } = await api.post('/api/auth/register', payload);
  return data;
}

export async function loginRequest(payload) {
  const { data } = await api.post('/api/auth/login', payload);
  return data;
}

export async function createEvent(payload) {
  const { data } = await api.post('/api/events', payload);
  return data;
}

export async function fetchMyEvents() {
  const { data } = await api.get('/api/events/my-events');
  return data;
}

export async function getEvent(eventId) {
  const { data } = await api.get(`/api/events/${eventId}`);
  return data;
}

export async function listEventsAdmin() {
  const { data } = await api.get('/api/events');
  return data;
}

export async function deleteEvent(eventId) {
  const { data } = await api.delete(`/api/events/${eventId}`);
  return data;
}

export async function confirmTransaction(payload) {
  const { data } = await api.post('/api/transactions/confirm', payload);
  return data;
}

/** Guest checkout: create Razorpay order (server). */
export async function createRazorpayOrder(payload) {
  const { data } = await api.post('/api/payments/create-order', payload);
  return data;
}

/** After Razorpay Checkout success: verify signature and record transaction. */
export async function verifyRazorpayPayment(payload) {
  const { data } = await api.post('/api/payments/verify', payload);
  return data;
}

export async function addTransaction(payload) {
  const { data } = await api.post('/api/transactions/add', payload);
  return data;
}

export async function getTransactions(eventId) {
  const { data } = await api.get(`/api/transactions/${eventId}`);
  return data;
}

export async function inviteFamilyAccess(payload) {
  const { data } = await api.post('/api/access/invite', payload);
  return data;
}

/** Token-based family dashboard (no JWT). */
export async function getAccessDashboard(token) {
  const { data } = await api.get(`/api/access/${token}`);
  return data;
}
