import Cookies from 'js-cookie'
import { isDummyToken, getMockDashboardData } from './dummyDb'

const BASE_URL =
  'https://v9fes04dwf.execute-api.eu-north-1.amazonaws.com/api/referrals'

function authHeaders() {
  const token = Cookies.get('jwt_token')
  const headers = { 'Content-Type': 'application/json' }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  return headers
}

/**
 * Fetch referrals from the API (or mock store for dummy sessions).
 *
 * When the session token is a locally-issued dummy JWT, we return
 * deterministic mock data so the dashboard is fully functional
 * without hitting the real backend.
 *
 * @param {Object} options
 * @param {string} [options.search]  filter by name or service (search param)
 * @param {string} [options.sort]    "asc" (oldest first) or "desc" (newest first)
 * @param {string|number} [options.id] fetch a single referral by id
 * @returns {Promise<Object>} the parsed JSON response body.
 * @throws  {Error} with the API message + status when the request fails.
 */
export async function fetchReferrals(options = {}) {
  const token = Cookies.get('jwt_token')

  // Dummy session → return mock data (supports search / sort / id)
  if (isDummyToken(token)) {
    // simulate a tiny network delay
    await new Promise((r) => setTimeout(r, 250))
    return getMockDashboardData(token, options)
  }

  const params = new URLSearchParams()
  if (options.id != null && options.id !== '') {
    params.set('id', String(options.id))
  }
  if (options.search != null && options.search !== '') {
    params.set('search', options.search)
  }
  if (options.sort != null && options.sort !== '') {
    params.set('sort', options.sort)
  }

  const url = params.toString() ? `${BASE_URL}?${params.toString()}` : BASE_URL

  const res = await fetch(url, {
    method: 'GET',
    headers: authHeaders(),
  })

  const text = await res.text()
  let body = null
  try {
    body = text ? JSON.parse(text) : {}
  } catch {
    body = {}
  }

  if (!res.ok) {
    const message =
      (body && body.message) ||
      `Request failed (status ${res.status})`
    const err = new Error(message)
    err.status = res.status
    throw err
  }

  // The API signals failures via a `success: false` field even on HTTP 200.
  if (body && body.success === false) {
    const message =
      (body && body.message) || 'Request failed'
    const err = new Error(message)
    throw err
  }

  return body
}

/**
 * Normalises the API response into an array of referral rows.
 * The response shape can vary:
 *  - { referrals: [...] }
 *  - { data: { referrals: [...] } }
 *  - { data: [...] }
 *  - { data: { ...single row } }   (when fetching by id)
 *  - [...] (bare array)
 */
export function extractReferralArray(body) {
  if (Array.isArray(body)) return body
  if (Array.isArray(body.referrals)) return body.referrals
  if (body.data) {
    if (Array.isArray(body.data)) return body.data
    if (Array.isArray(body.data.referrals)) return body.data.referrals
    // single object row (detail fetch by id)
    if (body.data.id != null) return [body.data]
  }
  // single object row at the top level
  if (body && body.id != null) return [body]
  return []
}

/**
 * Normalises a single-referral fetch into a row object (or null).
 */
export function extractSingleReferral(body, requestedId) {
  const rows = extractReferralArray(body)
  if (rows.length === 0) return null
  if (requestedId == null || requestedId === '') return rows[0]
  const match = rows.find((r) => String(r.id) === String(requestedId))
  return match || rows[0]
}
