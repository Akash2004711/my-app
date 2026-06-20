/**
 * Converts an ISO date string (YYYY-MM-DD or full ISO) to YYYY/MM/DD.
 * Falls back gracefully when the input is already non-ISO.
 */
export function formatDateDisplay(isoDate) {
  if (!isoDate) return '—'
  const s = String(isoDate)
  // If it looks like YYYY-MM-DD, just swap the dashes for slashes.
  const dateOnly = s.split('T')[0]
  const m = dateOnly.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (m) {
    return `${m[1]}/${m[2]}/${m[3]}`
  }
  // Try parsing as a Date and rebuilding the components.
  const d = new Date(s)
  if (!isNaN(d.getTime())) {
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    return `${yyyy}/${mm}/${dd}`
  }
  return s
}

/**
 * Formats a number as USD currency with no decimal digits, en-US style.
 * e.g. 1234 -> "$1,234"
 */
export function formatProfit(value) {
  if (value === null || value === undefined || value === '') return '—'
  const num = Number(value)
  if (isNaN(num)) return String(value)
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(num)
}
