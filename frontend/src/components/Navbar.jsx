import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">🅿 ParkSpot</Link>
      <div className="navbar-links">
        <Link to="/search">Find parking</Link>
        {user ? (
          <>
            {user.role === 'owner' && (
              <>
                <Link to="/owner/dashboard">My listings</Link>
                <Link to="/owner/earnings">Earnings</Link>
              </>
            )}
            {user.role === 'driver' && <Link to="/bookings">My bookings</Link>}
            {user.role === 'admin'  && <Link to="/admin">Admin panel</Link>}
            <Link to="/profile">Profile</Link>
            <button onClick={handleLogout} className="btn-ghost">Sign out</button>
          </>
        ) : (
          <>
            <Link to="/login">Sign in</Link>
            <Link to="/register" className="btn-primary">Get started</Link>
          </>
        )}
      </div>
    </nav>
  );
}
