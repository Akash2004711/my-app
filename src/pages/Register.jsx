import { useState } from 'react'
import { Link, useNavigate, useSearchParams, Navigate } from 'react-router-dom'
import Cookies from 'js-cookie'
import {
  generateOtp,
  verifyOtp,
  createUser,
  findUserByEmail,
  findUserByPhone,
  createDummyJwt,
} from '../api/dummyDb'

const TABS = [
  { id: 'email', label: 'Email' },
  { id: 'google', label: 'Google' },
  { id: 'gmail', label: 'Gmail' },
  { id: 'mobile', label: 'Mobile' },
]

export default function Register() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  // Authenticated users visiting /register are redirected to /.
  const token = Cookies.get('jwt_token')
  if (token) return <Navigate to="/" replace />

  const initialTab = searchParams.get('tab') || 'email'
  const [tab, setTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'email'
  )

  // shared form state
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // OTP flow state
  const [step, setStep] = useState('form') // 'form' | 'otp'
  const [otpIdentifier, setOtpIdentifier] = useState('')
  const [generatedOtp, setGeneratedOtp] = useState('')
  const [otpInput, setOtpInput] = useState('')

  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)

  function resetToForm() {
    setStep('form')
    setOtpInput('')
    setGeneratedOtp('')
    setError('')
    setInfo('')
  }

  function switchTab(nextTab) {
    setTab(nextTab)
    resetToForm()
  }

  /* ---------- validation helpers ---------- */
  function validateEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  }
  function validatePhone(value) {
    return /^\+?[\d\s-]{7,15}$/.test(value)
  }

  /* ---------- send OTP (start registration) ---------- */
  function handleSendOtp(e) {
    e.preventDefault()
    setError('')
    setInfo('')

    // common: name required
    if (!name.trim()) {
      setError('Please enter your name.')
      return
    }

    let identifier = ''
    let provider = 'email'

    if (tab === 'email') {
      if (!validateEmail(email)) {
        setError('Please enter a valid email address.')
        return
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.')
        return
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.')
        return
      }
      if (findUserByEmail(email)) {
        setError('An account with this email already exists. Please sign in instead.')
        return
      }
      identifier = email
      provider = 'email'
    } else if (tab === 'google') {
      if (!validateEmail(email)) {
        setError('Please enter a valid Google email address.')
        return
      }
      if (findUserByEmail(email)) {
        setError('An account with this Google email already exists. Please sign in instead.')
        return
      }
      identifier = email
      provider = 'google'
    } else if (tab === 'gmail') {
      if (!validateEmail(email)) {
        setError('Please enter a valid Gmail address.')
        return
      }
      if (!email.toLowerCase().endsWith('@gmail.com')) {
        setError('Please use a valid @gmail.com address.')
        return
      }
      if (findUserByEmail(email)) {
        setError('An account with this Gmail already exists. Please sign in instead.')
        return
      }
      identifier = email
      provider = 'gmail'
    } else if (tab === 'mobile') {
      if (!validatePhone(phone)) {
        setError('Please enter a valid phone number (e.g. +1234567890).')
        return
      }
      if (findUserByPhone(phone)) {
        setError('An account with this phone already exists. Please sign in instead.')
        return
      }
      identifier = phone
      provider = 'mobile'
    }

    const code = generateOtp(identifier)
    setGeneratedOtp(code)
    setOtpIdentifier(identifier)
    setStep('otp')
    setInfo(
      `A verification code has been sent to ${identifier}. (Demo code: ${code})`
    )
  }

  /* ---------- verify OTP & create account ---------- */
  async function handleVerifyAndRegister(e) {
    e.preventDefault()
    setError('')

    const result = verifyOtp(otpIdentifier, otpInput)
    if (!result.ok) {
      setError(result.message)
      return
    }

    setLoading(true)
    try {
      let provider = 'email'
      let userData = { name: name.trim() }

      if (tab === 'email') {
        provider = 'email'
        userData.email = email
        userData.password = password
      } else if (tab === 'google') {
        provider = 'google'
        userData.email = email
      } else if (tab === 'gmail') {
        provider = 'gmail'
        userData.email = email
      } else if (tab === 'mobile') {
        provider = 'mobile'
        userData.phone = phone
        if (email) userData.email = email
      }

      userData.provider = provider

      const res = createUser(userData)
      if (!res.ok) {
        setError(res.message)
        setLoading(false)
        return
      }

      // Auto-login the newly registered user
      const jwt = createDummyJwt(res.user)
      Cookies.set('jwt_token', jwt)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleResendOtp() {
    const code = generateOtp(otpIdentifier)
    setGeneratedOtp(code)
    setOtpInput('')
    setError('')
    setInfo(`A new verification code has been sent to ${otpIdentifier}. (Demo code: ${code})`)
  }

  /* ---------- render ---------- */
  return (
    <div className="login-page">
      <div className="login-card register-card">
        <h1 className="login-brand">Go Business</h1>
        <p className="login-tagline">Create your account to get started.</p>

        {step === 'form' && (
          <>
            {/* Tabs */}
            <div className="auth-tabs" role="tablist">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  className={'auth-tab' + (tab === t.id ? ' active' : '')}
                  onClick={() => switchTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSendOtp} className="login-form" noValidate>
              {/* Name (all tabs) */}
              <div className="form-field">
                <label htmlFor="reg-name">Full name</label>
                <input
                  id="reg-name"
                  type="text"
                  placeholder="Jane Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              {/* Email (email / google / gmail tabs) */}
              {tab !== 'mobile' && (
                <div className="form-field">
                  <label htmlFor="reg-email">
                    {tab === 'gmail' ? 'Gmail address' : 'Email'}
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    placeholder={
                      tab === 'gmail' ? 'you@gmail.com' : 'you@example.com'
                    }
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              )}

              {/* Password (email tab only) */}
              {tab === 'email' && (
                <>
                  <div className="form-field">
                    <label htmlFor="reg-password">Password</label>
                    <input
                      id="reg-password"
                      type="password"
                      placeholder="At least 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="reg-confirm">Confirm password</label>
                    <input
                      id="reg-confirm"
                      type="password"
                      placeholder="Re-enter password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                </>
              )}

              {/* Phone (mobile tab) */}
              {tab === 'mobile' && (
                <div className="form-field">
                  <label htmlFor="reg-phone">Mobile number</label>
                  <input
                    id="reg-phone"
                    type="tel"
                    placeholder="+1 234 567 890"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              )}

              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}

              <button type="submit" className="btn btn-primary btn-block">
                {tab === 'mobile' ? 'Send OTP' : 'Send verification code'}
              </button>
            </form>

            <p className="auth-switch">
              Already have an account?{' '}
              <Link to="/login" state={{ tab }}>
                Sign in
              </Link>
            </p>
          </>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyAndRegister} className="login-form" noValidate>
            {info && (
              <p className="form-info" role="status">
                {info}
              </p>
            )}

            <div className="form-field">
              <label htmlFor="reg-otp">Enter OTP</label>
              <input
                id="reg-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="6-digit code"
                value={otpInput}
                onChange={(e) =>
                  setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                }
                className="otp-input"
                autoComplete="one-time-code"
              />
            </div>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={loading}
            >
              {loading ? 'Creating account…' : 'Verify & create account'}
            </button>

            <div className="otp-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={resetToForm}
              >
                ← Back
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleResendOtp}
              >
                Resend code
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
