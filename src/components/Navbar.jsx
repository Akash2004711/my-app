import { Link, useNavigate } from 'react-router-dom'
import Cookies from 'js-cookie'

export default function Navbar() {
  const navigate = useNavigate()

  function handleLogout() {
    Cookies.remove('jwt_token')
    navigate('/login', { replace: true })
  }

  return (
    <header className="navbar">
      <Link to="/" className="navbar-brand" aria-label="Go to dashboard home">
        Go Business
      </Link>
      <nav aria-label="Primary" className="navbar-nav">
        <Link to="/" className="navbar-link">
          Home
        </Link>
        <button type="button" className="btn btn-ghost" onClick={handleLogout}>
          Log out
        </button>
      </nav>
    </header>
  )
}
