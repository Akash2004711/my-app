import { useState } from 'react'
import { useNavigate, Navigate, Link } from 'react-router-dom'
import Cookies from 'js-cookie'
import { signin } from '../api/auth'
import {
  findUserByEmail,
  findUserByPhone,
  generateOtp,
  verifyOtp,
  createDummyJwt,
} from '../api/dummyDb'

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)

  // social-login inline panel state
  const [socialMethod, setSocialMethod] = useState(null) // null | 'google' | 'gmail' | 'mobile'
  const [socialInput, setSocialInput] = useState('')
  const [socialStep, setSocialStep] = useState('input') // 'input' | 'otp'
  const [otpInput, setOtpInput] = useState('')

  // Authenticated users visiting /login are redirected to /.
  const token = Cookies.get('jwt_token')
  if (token) {
    return <Navigate to="/" replace />
  }

  /* ---------- email / password login ---------- */
  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)
    try {
      const jwt = await signin(email, password)
      Cookies.set('jwt_token', jwt)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || 'Invalid email or password')
    } finally {
      setLoading(false)
    }
  }

  /* ---------- social login flow ---------- */
  function startSocial(method) {
    setSocialMethod(method)
    setSocialInput('')
    setOtpInput('')
    setSocialStep('input')
    setError('')
    setInfo('')
  }

  function cancelSocial() {
    setSocialMethod(null)
    setSocialInput('')
    setOtpInput('')
    setSocialStep('input')
    setError('')
    setInfo('')
  }

  function resolveSocialUser() {
    if (socialMethod === 'mobile') {
      return findUserByPhone(socialInput.trim())
    }
    return findUserByEmail(socialInput.trim())
  }

  function handleSocialSendOtp(e) {
    e.preventDefault()
    setError('')
    setInfo('')

    const user = resolveSocialUser()
    if (!user) {
      setError(
        'No account found with these details. Please register first.'
      )
      return
    }

    const identifier =
      socialMethod === 'mobile' ? socialInput.trim() : socialInput.trim()
    const code = generateOtp(identifier)
    setSocialStep('otp')
    setInfo(
      `A verification code has been sent to ${identifier}. (Demo code: ${code})`
    )
  }

  function handleSocialVerify(e) {
    e.preventDefault()
    setError('')

    const identifier =
      socialMethod === 'mobile' ? socialInput.trim() : socialInput.trim()
    const result = verifyOtp(identifier, otpInput)
    if (!result.ok) {
      setError(result.message)
      return
    }

    const user = resolveSocialUser()
    if (!user) {
      setError('Account not found. Please register first.')
      return
    }

    const jwt = createDummyJwt(user)
    Cookies.set('jwt_token', jwt)
    navigate('/', { replace: true })
  }

  function handleSocialResend() {
    const identifier =
      socialMethod === 'mobile' ? socialInput.trim() : socialInput.trim()
    const code = generateOtp(identifier)
    setOtpInput('')
    setError('')
    setInfo(`A new code has been sent to ${identifier}. (Demo code: ${code})`)
  }

  const socialLabel = {
    google: 'Google',
    gmail: 'Gmail',
    mobile: 'Mobile',
  }[socialMethod] || ''

  /* ---------- render ---------- */
  return (
    <div className="login-page">
      <div className="login-card">
        <h1 className="login-brand">Go Business</h1>
        <p className="login-tagline">Sign in to open your referral dashboard.</p>

        {!socialMethod && (
          <>
            <form onSubmit={handleSubmit} className="login-form" noValidate>
              <div className="form-field">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>

              <div className="form-field">
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  name="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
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
                {loading ? 'Signing in…' : 'Sign in'}
              </button>
            </form>

            <div className="auth-divider">
              <span>or continue with</span>
            </div>

            <div className="social-buttons">
              <button
                type="button"
                className="social-btn"
                onClick={() => startSocial('google')}
              >
                <svg className="social-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/>
                </svg>
                Google
              </button>

              <button
                type="button"
                className="social-btn"
                onClick={() => startSocial('gmail')}
              >
                <svg className="social-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#EA4335" d="M5.5 11.5 12 16l6.5-4.5V8l-6.5 4.5L5.5 8z"/>
                  <path fill="#4285F4" d="M5.5 8v3.5L12 16V8z" opacity=".6"/>
                </svg>
                Gmail
              </button>

              <button
                type="button"
                className="social-btn"
                onClick={() => startSocial('mobile')}
              >
                <svg className="social-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#34A853" d="M17 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm-5 19a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm5-3H7V5h10z"/>
                </svg>
                Mobile
              </button>
            </div>

            <p className="auth-switch">
              Don't have an account?{' '}
              <Link to="/register">Register</Link>
            </p>
          </>
        )}

        {/* ---------- social login panel ---------- */}
        {socialMethod && socialStep === 'input' && (
          <form onSubmit={handleSocialSendOtp} className="login-form" noValidate>
            <button
              type="button"
              className="btn btn-ghost btn-sm social-back"
              onClick={cancelSocial}
            >
              ← Back
            </button>

            <div className="form-field">
              <label htmlFor="social-input">
                {socialMethod === 'mobile'
                  ? 'Mobile number'
                  : socialMethod === 'gmail'
                    ? 'Gmail address'
                    : 'Google email'}
              </label>
              <input
                id="social-input"
                type={socialMethod === 'mobile' ? 'tel' : 'email'}
                placeholder={
                  socialMethod === 'mobile'
                    ? '+1 234 567 890'
                    : socialMethod === 'gmail'
                      ? 'you@gmail.com'
                      : 'you@gmail.com'
                }
                value={socialInput}
                onChange={(e) => setSocialInput(e.target.value)}
                autoFocus
              />
            </div>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="btn btn-primary btn-block">
              Continue with {socialLabel}
            </button>

            {error && (
              <p className="auth-switch" style={{ textAlign: 'center' }}>
                Need an account?{' '}
                <Link to={`/register?tab=${socialMethod}`}>
                  Register with {socialLabel}
                </Link>
              </p>
            )}
          </form>
        )}

        {socialMethod && socialStep === 'otp' && (
          <form onSubmit={handleSocialVerify} className="login-form" noValidate>
            {info && (
              <p className="form-info" role="status">
                {info}
              </p>
            )}

            <div className="form-field">
              <label htmlFor="login-otp">Enter OTP</label>
              <input
                id="login-otp"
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
                autoFocus
              />
            </div>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="btn btn-primary btn-block">
              Verify & sign in
            </button>

            <div className="otp-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setSocialStep('input')
                  setOtpInput('')
                  setError('')
                  setInfo('')
                }}
              >
                ← Back
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleSocialResend}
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
