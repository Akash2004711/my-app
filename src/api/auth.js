const SIGNIN_URL =
  'https://v9fes04dwf.execute-api.eu-north-1.amazonaws.com/api/auth/signin'

import {
  findUserByEmail,
  findUserByPhone,
  verifyPassword,
  createDummyJwt,
} from './dummyDb'

/**
 * Signs a user in with email/password.
 *
 * Auth priority:
 *  1. Check the local dummy database. If the email exists there,
 *     verify the password and return a dummy JWT.
 *  2. If the email is NOT in the dummy DB, fall back to the real
 *     API (so the original test credentials still work).
 *
 * @returns {Promise<string>} the JWT token on success.
 * @throws  {Error} with the API message on failure.
 */
export async function signin(email, password) {
  // 1 — try the dummy database first
  const localUser = findUserByEmail(email)
  if (localUser) {
    if (!verifyPassword(localUser, password)) {
      throw new Error('Invalid email or password')
    }
    return createDummyJwt(localUser)
  }

  // 2 — fall back to the real API for pre-existing test accounts
  const res = await fetch(SIGNIN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  let body = null
  const text = await res.text()
  try {
    body = text ? JSON.parse(text) : {}
  } catch {
    body = {}
  }

  if (!res.ok) {
    const message =
      (body && body.message) ||
      `Sign in failed (status ${res.status})`
    throw new Error(message)
  }

  // Token is nested under data.token per the API contract.
  const token = body && body.data && body.data.token
  if (!token) {
    throw new Error('Sign in failed: no token returned.')
  }
  return token
}

/**
 * Social login (Google / Gmail / Mobile).
 * Looks up the user in the dummy DB by email or phone.
 * If found, returns a dummy JWT; otherwise returns null so the
 * caller can redirect to the register page.
 */
export function socialLogin({ provider, email, phone }) {
  let user = null
  if (email) user = findUserByEmail(email)
  if (!user && phone) {
    user = findUserByPhone(phone)
  }
  if (!user) return null
  return createDummyJwt(user)
}
