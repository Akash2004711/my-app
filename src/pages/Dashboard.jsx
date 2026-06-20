import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { fetchReferrals, extractReferralArray } from '../api/referrals'
import { formatDateDisplay, formatProfit } from '../utils/format'

const PAGE_SIZE = 10

/* ---- flexible field getters (the API field names can vary) ---- */
function pick(row, candidates) {
  if (!row || typeof row !== 'object') return ''
  for (const c of candidates) {
    if (row[c] !== null && row[c] !== undefined && row[c] !== '') return row[c]
  }
  return ''
}

const SERVICE_FIELDS = ['service', 'serviceName', 'service_name', 'name']
const YOUR_REFERRALS_FIELDS = ['yourReferrals', 'your_referrals', 'referrals', 'totalReferrals', 'total_referrals', 'yourReferral']
const ACTIVE_REFERRALS_FIELDS = ['activeReferrals', 'active_referrals', 'active', 'activeReferral']
const TOTAL_EARNINGS_FIELDS = ['totalRefEarnings', 'total_earnings', 'totalRefEarning', 'totalEarnings', 'earnings', 'totalEarning']

const LINK_FIELDS = ['link', 'referralLink', 'referral_link', 'url', 'referralUrl']
const CODE_FIELDS = ['code', 'referralCode', 'referral_code']

function unwrapData(body) {
  if (body && body.data && typeof body.data === 'object' && !Array.isArray(body.data)) {
    return body.data
  }
  return body || {}
}

export default function Dashboard() {
  const navigate = useNavigate()

  const [metrics, setMetrics] = useState([])
  const [serviceSummary, setServiceSummary] = useState([])
  const [referral, setReferral] = useState({ link: '', code: '' })
  const [referrals, setReferrals] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [sort, setSort] = useState('desc')
  const [page, setPage] = useState(1)

  const [copied, setCopied] = useState('')

  // Debounce the search input so we don't fire a request on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 400)
    return () => clearTimeout(t)
  }, [search])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const body = await fetchReferrals({
        search: debouncedSearch || undefined,
        sort,
      })
      const root = unwrapData(body)

      setMetrics(root.metrics || root.overview || [])
      setServiceSummary(
        Array.isArray(root.serviceSummary)
          ? root.serviceSummary
          : Array.isArray(root.service_summary)
            ? root.service_summary
            : root.serviceSummary
              ? [root.serviceSummary]
              : []
      )

      const referralObj = root.referral || root.referralLink || root.referral_link || {}
      setReferral({
        link: pick(referralObj, LINK_FIELDS),
        code: pick(referralObj, CODE_FIELDS),
      })

      setReferrals(extractReferralArray(body))
    } catch (err) {
      const status = err.status ? ` (status ${err.status})` : ''
      setError(`${err.message || 'Failed to load referrals'}${status}`)
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, sort])

  useEffect(() => {
    load()
  }, [load])

  // Reset to the first page whenever the result set changes.
  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, sort])

  /* ---- pagination maths ---- */
  const total = referrals.length
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const startIdx = (safePage - 1) * PAGE_SIZE
  const endIdx = Math.min(startIdx + PAGE_SIZE, total)
  const pageRows = referrals.slice(startIdx, endIdx)

  const from = total === 0 ? 0 : startIdx + 1
  const to = total === 0 ? 0 : endIdx

  /* ---- copy to clipboard ---- */
  async function copyText(text, key) {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // Fallback for browsers without the async clipboard API.
      const ta = document.createElement('textarea')
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopied(key)
    setTimeout(() => setCopied(''), 1500)
  }

  function handleRowClick(id) {
    navigate(`/referral/${id}`)
  }

  return (
    <div className="app-shell">
      <Navbar />

      <main className="dashboard">
        {/* Page header */}
        <div className="page-header">
          <h1>Referral Dashboard</h1>
          <p className="subtitle">
            Track your referrals, earnings, and partner activity in one place.
          </p>
        </div>

        {loading && (
          <div className="state-card" role="status">
            <span className="spinner" aria-hidden="true" />
            Loading your referrals…
          </div>
        )}

        {error && (
          <div className="state-card state-error" role="alert">
            {error}
          </div>
        )}

        {!loading && !error && (
          <>
            {/* Overview */}
            <section
              className="panel"
              role="region"
              aria-label="Overview metrics"
            >
              <h2 className="panel-title">Overview</h2>
              <div className="metric-grid">
                {metrics.length === 0 && (
                  <p className="muted">No metrics available.</p>
                )}
                {metrics.map((m, i) => (
                  <div className="metric-card" key={i}>
                    <span className="metric-value">
                      {String(m.value ?? '')}
                    </span>
                    <span className="metric-label">
                      {String(m.label ?? '')}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Service summary */}
            <section className="panel" aria-label="Service summary">
              <h2 className="panel-title">Service summary</h2>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Service</th>
                      <th>Your Referrals</th>
                      <th>Active Referrals</th>
                      <th>Total Ref. Earnings</th>
                    </tr>
                  </thead>
                  <tbody>
                    {serviceSummary.length === 0 && (
                      <tr>
                        <td colSpan={4} className="empty-cell">
                          No service data available.
                        </td>
                      </tr>
                    )}
                    {serviceSummary.map((row, i) => (
                      <tr key={i}>
                        <td>{String(pick(row, SERVICE_FIELDS) ?? '')}</td>
                        <td>{String(pick(row, YOUR_REFERRALS_FIELDS) ?? '')}</td>
                        <td>{String(pick(row, ACTIVE_REFERRALS_FIELDS) ?? '')}</td>
                        <td>{formatProfit(pick(row, TOTAL_EARNINGS_FIELDS))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Share referral */}
            <section className="panel" aria-label="Share referral">
              <h2 className="panel-title">Refer friends and earn more</h2>
              <div className="share-grid">
                <div className="share-field">
                  <label htmlFor="referral-link">Your Referral Link</label>
                  <div className="copy-row">
                    <input
                      id="referral-link"
                      type="text"
                      readOnly
                      value={referral.link}
                      onFocus={(e) => e.target.select()}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => copyText(referral.link, 'link')}
                    >
                      {copied === 'link' ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </div>
                <div className="share-field">
                  <label htmlFor="referral-code">Your Referral Code</label>
                  <div className="copy-row">
                    <input
                      id="referral-code"
                      type="text"
                      readOnly
                      value={referral.code}
                      onFocus={(e) => e.target.select()}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => copyText(referral.code, 'code')}
                    >
                      {copied === 'code' ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* All referrals */}
            <section className="panel" aria-label="All referrals">
              <div className="table-head">
                <h2 className="panel-title">All referrals</h2>
                <div className="table-controls">
                  <label className="search-field">
                    <span className="sr-only">Search referrals</span>
                    <input
                      type="text"
                      placeholder="Name or service…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      aria-label="Search referrals"
                    />
                  </label>
                  <label className="sort-field">
                    Sort by date
                    <select
                      value={sort}
                      onChange={(e) => setSort(e.target.value)}
                    >
                      <option value="desc">Newest first</option>
                      <option value="asc">Oldest first</option>
                    </select>
                  </label>
                </div>
              </div>

              <div className="table-wrap">
                <table className="data-table referral-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Service</th>
                      <th>Date</th>
                      <th>Profit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.length === 0 && (
                      <tr>
                        <td colSpan={4} className="empty-cell">
                          No matching entries
                        </td>
                      </tr>
                    )}
                    {pageRows.map((row) => (
                      <tr
                        key={row.id}
                        className="clickable-row"
                        onClick={() => handleRowClick(row.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            handleRowClick(row.id)
                          }
                        }}
                        tabIndex={0}
                      >
                        <td>{String(row.name ?? '')}</td>
                        <td>{String(row.serviceName ?? row.service ?? '')}</td>
                        <td>{formatDateDisplay(row.date)}</td>
                        <td>{formatProfit(row.profit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="pagination">
                <div className="pagination-summary">
                  Showing {from}–{to} of {total} entries
                </div>
                <div className="pagination-controls">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                  >
                    Previous
                  </button>
                  {totalPages > 1 &&
                    Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (p) => (
                        <button
                          key={p}
                          type="button"
                          className={
                            'page-btn' + (p === safePage ? ' active' : '')
                          }
                          onClick={() => setPage(p)}
                        >
                          {p}
                        </button>
                      )
                    )}
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage >= totalPages}
                  >
                    Next
                  </button>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}
