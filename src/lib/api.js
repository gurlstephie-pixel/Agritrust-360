// src/lib/api.js
// Utility to call our Express backend with the user's Supabase JWT

import { supabase } from './supabase.js'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000'

/**
 * Make an authenticated request to our backend.
 * Automatically attaches the Supabase session token.
 */
async function apiRequest(path, options = {}) {
  // Get current session token
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.access_token) {
    throw new Error('Not authenticated')
  }

  const response = await fetch(`${BACKEND_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.access_token}`,
      ...options.headers,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || `Request failed: ${response.status}`)
  }

  return data
}

// ── Stripe Connect
export const connectAPI = {
  onboard:   () => apiRequest('/api/connect/onboard', { method: 'POST' }),
  status:    () => apiRequest('/api/connect/status'),
  dashboard: () => apiRequest('/api/connect/dashboard'),
}

// ── Checkout
export const checkoutAPI = {
  create: (transactionId) =>
    apiRequest('/api/checkout/create', {
      method: 'POST',
      body:   { transactionId },
    }),
  status: (transactionId) =>
    apiRequest(`/api/checkout/status/${transactionId}`),
}

// ── Escrow
export const escrowAPI = {
  pending: () => apiRequest('/api/escrow/pending'),
  history: () => apiRequest('/api/escrow/history'),
  approve: (transactionId) =>
    apiRequest(`/api/escrow/approve/${transactionId}`, { method: 'POST' }),
  reject: (transactionId, reason) =>
    apiRequest(`/api/escrow/reject/${transactionId}`, {
      method: 'POST',
      body:   { reason },
    }),
}