import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { stripHtml, truncate } from '../utils/sanitize';

// #7 — sanitise any error string coming from the API before rendering
const safeError = (err) =>
  truncate(stripHtml(err?.response?.data?.message || err?.message || ''), 200);

export function Login() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const [form, setForm]     = useState({ email: '', password: '' });
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(form.email.trim(), form.password);
      if (user.role === 'owner') navigate('/owner/dashboard');
      else if (user.role === 'admin') navigate('/admin');
      else navigate('/search');
    } catch (err) {
      setError(safeError(err) || 'Sign in failed — please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Sign in</h1>
        <p>Welcome back to ParkSpot</p>
        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            name="email" type="email"
            value={form.email} onChange={handleChange}
            autoComplete="email" required
          />
          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            name="password" type="password"
            value={form.password} onChange={handleChange}
            autoComplete="current-password" required
          />
          {error && <p className="error-msg" role="alert">{error}</p>}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="auth-alt">
          New to ParkSpot? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}

export function Register() {
  const [searchParams] = useSearchParams();
  const { register }   = useAuth();
  const navigate       = useNavigate();

  // #9 — only allow driver/owner from URL param — block ?role=admin
  const rawRole = searchParams.get('role');
  const safeInitialRole = rawRole === 'owner' ? 'owner' : 'driver';

  const [form, setForm] = useState({
    name: '', email: '', password: '', phone: '',
    role: safeInitialRole,
  });
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // #6 — client-side password policy (mirrors server-side)
    if (form.password.length < 8) {
      return setError('Password must be at least 8 characters.');
    }
    if (!/[A-Z]/.test(form.password)) {
      return setError('Password must include at least one uppercase letter.');
    }
    if (!/[0-9]/.test(form.password)) {
      return setError('Password must include at least one number.');
    }

    setLoading(true);
    try {
      const user = await register({
        name:     form.name.trim(),
        email:    form.email.trim(),
        password: form.password,
        phone:    form.phone.trim(),
        role:     form.role === 'owner' ? 'owner' : 'driver', // double-enforce
      });
      if (user.role === 'owner') navigate('/owner/dashboard');
      else navigate('/search');
    } catch (err) {
      setError(safeError(err) || 'Registration failed — please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Create account</h1>
        <p>Join ParkSpot — {form.role === 'owner' ? 'list your space' : 'find parking'}</p>

        <div className="role-toggle" role="group" aria-label="Account type">
          <button type="button"
            className={form.role === 'driver' ? 'active' : ''}
            onClick={() => setForm(p => ({ ...p, role: 'driver' }))}>
            Driver
          </button>
          <button type="button"
            className={form.role === 'owner' ? 'active' : ''}
            onClick={() => setForm(p => ({ ...p, role: 'owner' }))}>
            Parking owner
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="reg-name">Full name</label>
          <input id="reg-name" name="name" value={form.name}
            onChange={handleChange} autoComplete="name" required maxLength={80} />

          <label htmlFor="reg-email">Email</label>
          <input id="reg-email" name="email" type="email" value={form.email}
            onChange={handleChange} autoComplete="email" required />

          <label htmlFor="reg-phone">Phone</label>
          <input id="reg-phone" name="phone" type="tel" value={form.phone}
            onChange={handleChange} autoComplete="tel" />

          <label htmlFor="reg-password">Password</label>
          <input id="reg-password" name="password" type="password" value={form.password}
            onChange={handleChange} autoComplete="new-password"
            required minLength={8}
            aria-describedby="pw-hint"
          />
          <small id="pw-hint" style={{ color: 'var(--text-muted)' }}>
            Min 8 chars, one uppercase letter, one number.
          </small>

          {error && <p className="error-msg" role="alert">{error}</p>}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>
        <p className="auth-alt">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
