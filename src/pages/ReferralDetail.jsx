import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { fetchReferrals, extractSingleReferral } from '../api/referrals'
import { formatDateDisplay, formatProfit } from '../utils/format'

export default function ReferralDetail() {
  const { id } = useParams()
  const [row, setRow] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setNotFound(false)
      setRow(null)
      try {
        const body = await fetchReferrals({ id })
        const match = extractSingleReferral(body, id)
        if (cancelled) return
        if (!match) {
          setNotFound(true)
        } else {
          setRow(match)
        }
      } catch (err) {
        if (cancelled) return
        // A failed fetch (including 404) falls back to the not-found experience.
        setNotFound(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [id])

  return (
    <div className="app-shell">
      <Navbar />

      <main className="dashboard detail-page">
        {loading && (
          <div className="state-card" role="status">
            <span className="spinner" aria-hidden="true" />
            Loading referral…
          </div>
        )}

        {!loading && notFound && (
          <div className="state-card not-found-card">
            <h1>Referral not found</h1>
            <p className="muted">
              We couldn't find a referral matching this link.
            </p>
            <Link to="/" className="btn btn-primary">
              ← Back to dashboard
            </Link>
          </div>
        )}

        {!loading && !notFound && row && (
          <>
            <Link to="/" className="back-link">
              ← Back to dashboard
            </Link>

            <h1>Referral Details</h1>
            <h2 className="partner-name">{String(row.name ?? '')}</h2>

            <dl className="detail-list">
              <div className="detail-row">
                <dt>Referral ID</dt>
                <dd>{String(row.id ?? '')}</dd>
              </div>
              <div className="detail-row">
                <dt>Service Name</dt>
                <dd>{String(row.serviceName ?? row.service ?? '')}</dd>
              </div>
              <div className="detail-row">
                <dt>Date</dt>
                <dd>{formatDateDisplay(row.date)}</dd>
              </div>
              <div className="detail-row">
                <dt>Profit</dt>
                <dd>{formatProfit(row.profit)}</dd>
              </div>
            </dl>
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}
