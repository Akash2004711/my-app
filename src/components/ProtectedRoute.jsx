import { Navigate } from 'react-router-dom'
import Cookies from 'js-cookie'

/**
 * Wraps a protected page. If the `jwt_token` cookie is missing,
 * the user is redirected to /login.
 */
export default function ProtectedRoute({ children }) {
  const token = Cookies.get('jwt_token')
  if (!token) {
    return <Navigate to="/login" replace />
  }
  return children
}
