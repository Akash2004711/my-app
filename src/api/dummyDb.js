/* ============================================================
   Dummy Database  ·  localStorage-based user store + OTP + JWT
   ------------------------------------------------------------
   This module simulates a backend auth system entirely in the
   browser so registration / login / OTP work without a server.
   ============================================================ */

const USERS_KEY = 'gb_dummy_users'
const OTP_KEY = 'gb_dummy_otp'
const SESSION_KEY = 'gb_dummy_session'

/* ---------- storage helpers ---------- */
function readUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || '[]')
  } catch {
    return []
  }
}
function writeUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

/* ---------- simple (non-cryptographic) password hash ---------- */
function hashPassword(pw) {
  // Lightweight reversible-ish obfuscation — demo only, NOT secure.
  let h = 0
  const salted = `gb_salt_${pw}_end`
  for (let i = 0; i < salted.length; i++) {
    h = (h << 5) - h + salted.charCodeAt(i)
    h |= 0
  }
  return btoa(`${h}_${salted.length}`)
}

function uid() {
  return 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

/* ---------- dummy JWT ---------- */
export function createDummyJwt(user) {
  const header = btoa(JSON.stringify({ alg: 'none', typ: 'JWT' }))
  const payload = btoa(
    JSON.stringify({
      sub: user.id,
      email: user.email || '',
      phone: user.phone || '',
      name: user.name,
      provider: user.provider,
      type: 'dummy',
      iat: Date.now(),
      exp: Date.now() + 24 * 60 * 60 * 1000,
    })
  )
  return `dummy.${header}.${payload}`
}

export function isDummyToken(token) {
  return typeof token === 'string' && token.startsWith('dummy.')
}

/* ============================================================
   OTP generation & verification
   ============================================================ */
export function generateOtp(identifier) {
  const code = String(Math.floor(100000 + Math.random() * 900000))
  const otpStore = readOtpStore()
  otpStore[identifier] = {
    code,
    expires: Date.now() + 5 * 60 * 1000, // 5 minutes
  }
  localStorage.setItem(OTP_KEY, JSON.stringify(otpStore))
  return code
}

function readOtpStore() {
  try {
    return JSON.parse(localStorage.getItem(OTP_KEY) || '{}')
  } catch {
    return {}
  }
}

export function verifyOtp(identifier, code) {
  const store = readOtpStore()
  const entry = store[identifier]
  if (!entry) return { ok: false, message: 'No OTP was sent. Please request a new code.' }
  if (Date.now() > entry.expires) {
    delete store[identifier]
    localStorage.setItem(OTP_KEY, JSON.stringify(store))
    return { ok: false, message: 'OTP expired. Please request a new code.' }
  }
  if (String(entry.code) !== String(code).trim()) {
    return { ok: false, message: 'Incorrect OTP. Please try again.' }
  }
  // consume the OTP
  delete store[identifier]
  localStorage.setItem(OTP_KEY, JSON.stringify(store))
  return { ok: true }
}

/* ============================================================
   User CRUD
   ============================================================ */
export function findUserByEmail(email) {
  const users = readUsers()
  const e = (email || '').toLowerCase().trim()
  return users.find((u) => (u.email || '').toLowerCase() === e) || null
}

export function findUserByPhone(phone) {
  const users = readUsers()
  const p = (phone || '').trim()
  return users.find((u) => (u.phone || '').trim() === p) || null
}

export function createUser({ name, email, password, phone, provider }) {
  const users = readUsers()

  // uniqueness checks
  if (email) {
    const exists = users.find(
      (u) => (u.email || '').toLowerCase() === email.toLowerCase().trim()
    )
    if (exists) {
      return { ok: false, message: 'An account with this email already exists.' }
    }
  }
  if (phone) {
    const exists = users.find((u) => (u.phone || '').trim() === phone.trim())
    if (exists) {
      return { ok: false, message: 'An account with this phone already exists.' }
    }
  }

  const user = {
    id: uid(),
    name: name || '',
    email: (email || '').toLowerCase().trim(),
    password: password ? hashPassword(password) : '',
    phone: (phone || '').trim(),
    provider: provider || 'email',
    verified: true,
    createdAt: new Date().toISOString(),
  }
  users.push(user)
  writeUsers(users)
  return { ok: true, user }
}

export function verifyPassword(user, password) {
  if (!user.password) return false
  return user.password === hashPassword(password)
}

/* ============================================================
   Mock referral data (returned for dummy-token sessions)
   ============================================================ */
const FIRST_NAMES = [
  'Alice', 'Brian', 'Carlos', 'Diana', 'Emma', 'Farhan', 'Grace', 'Henry',
  'Ivy', 'Jacob', 'Karen', 'Liam', 'Maya', 'Noah', 'Olivia', 'Pranav',
  'Quinn', 'Rosa', 'Samuel', 'Tara', 'Uma', 'Victor', 'Wendy', 'Xavier',
  'Yara', 'Zane', 'Aiden', 'Bella', 'Cody', 'Devi',
]
const LAST_NAMES = [
  'Johnson', 'Smith', 'Patel', 'Garcia', 'Kim', 'Nguyen', 'Brown', 'Lee',
  'Müller', 'Rossi', 'Silva', 'Khan', 'Olsen', 'Costa', 'Reyes',
]
const SERVICES = [
  'Cloud Hosting', 'Email Marketing', 'SEO Tools', 'CRM Platform',
  'Analytics Pro', 'Payment Gateway', 'Video Suite', 'Design Studio',
]

function seedRand(seed) {
  let s = seed
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

function buildMockReferrals(seedString) {
  const rand = seedRand(
    seedString.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  )
  const count = 30 + Math.floor(rand() * 25) // 30-54 referrals
  const rows = []
  for (let i = 0; i < count; i++) {
    const fn = FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)]
    const ln = LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)]
    const svc = SERVICES[Math.floor(rand() * SERVICES.length)]
    // dates spread across 2023-2024
    const year = 2023 + Math.floor(rand() * 2)
    const month = String(1 + Math.floor(rand() * 12)).padStart(2, '0')
    const day = String(1 + Math.floor(rand() * 28)).padStart(2, '0')
    rows.push({
      id: i + 1,
      name: `${fn} ${ln}`,
      serviceName: svc,
      date: `${year}-${month}-${day}`,
      profit: Math.floor(100 + rand() * 4900),
    })
  }
  return rows
}

export function getMockDashboardData(token, options = {}) {
  // decode the user identity from the dummy token
  let userName = 'user'
  let userId = 'USER'
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    userName = payload.name || 'user'
    userId = (payload.sub || 'user').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase()
  } catch {
    /* keep defaults */
  }

  let rows = buildMockReferrals(userName)

  // search filter
  if (options.search) {
    const q = options.search.toLowerCase()
    rows = rows.filter(
      (r) =>
        (r.name || '').toLowerCase().includes(q) ||
        (r.serviceName || '').toLowerCase().includes(q)
    )
  }

  // single referral by id
  if (options.id != null && options.id !== '') {
    const match = rows.find((r) => String(r.id) === String(options.id))
    if (match) {
      return { success: true, data: match }
    }
    return { success: false, data: null, message: 'Referral not found' }
  }

  // sort by date
  const dir = options.sort === 'asc' ? 1 : -1
  rows.sort((a, b) => {
    const da = new Date(a.date).getTime()
    const db = new Date(b.date).getTime()
    return (da - db) * dir
  })

  const activeCount = Math.floor(rows.length * 0.65)
  const totalEarnings = rows.reduce((s, r) => s + r.profit, 0)

  // serviceSummary is a single object (matching the real API shape)
  const serviceSummary = {
    service: 'All Services',
    yourReferrals: String(rows.length),
    activeReferrals: String(activeCount),
    totalRefEarnings: String(totalEarnings),
  }

  return {
    success: true,
    data: {
      metrics: [
        { label: 'Total Referrals', value: String(rows.length) },
        { label: 'Active Referrals', value: String(activeCount) },
        { label: 'Total Earnings', value: '$' + totalEarnings.toLocaleString('en-US') },
        { label: 'Pending Payouts', value: '$' + Math.floor(totalEarnings * 0.1).toLocaleString('en-US') },
      ],
      serviceSummary,
      referral: {
        link: `https://gobusiness.ref/r/${userId}`,
        code: userId,
      },
      referrals: rows,
    },
  }
}
