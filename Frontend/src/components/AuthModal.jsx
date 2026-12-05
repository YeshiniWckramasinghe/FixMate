import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import client, { apiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';

const HOME_BY_ROLE = {
  CUSTOMER: '/services',
  PROVIDER: '/provider/overview',
  ADMIN: '/admin/dashboard',
};

const HEADINGS = {
  login: ['Welcome back', 'Sign in to continue to your account.'],
  register: ['Create your account', 'Join FixMate and get things done.'],
  forgot: [
    'Forgot your password?',
    'Enter your email and we’ll send you a link to choose a new password.',
  ],
  reset: ['Choose a new password', 'Pick a new password for your account.'],
};

// Pop-up on top of the landing page. mode comes from the route:
//   login    /login            register /register
//   forgot   /forgot-password  reset    /reset-password?token=...
// The customer / professional toggle only matters when registering: on login
// the backend already knows the account's role and we redirect by that.
export default function AuthModal({ mode }) {
  const isRegister = mode === 'register';
  const isForgot = mode === 'forgot';
  const isReset = mode === 'reset';
  const hasRoleToggle = mode === 'login' || isRegister;

  const { login, register } = useAuth();
  const navigate = useNavigate();
  // The reset link looks like /reset-password?token=...
  const [params] = useSearchParams();
  const token = params.get('token');

  const [role, setRole] = useState('CUSTOMER');
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirm: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false); // reset link sent / password changed

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const close = () => navigate('/');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && navigate('/');
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isReset && form.password !== form.confirm) {
      setError('The two passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      if (isForgot) {
        await client.post('/api/auth/forgot-password', { email: form.email });
        setDone(true);
      } else if (isReset) {
        await client.post('/api/auth/reset-password', { token, newPassword: form.password });
        setDone(true);
      } else {
        // Same data the old pages sent to the backend.
        const result = isRegister
          ? await register({
              name: `${form.firstName.trim()} ${form.lastName.trim()}`.trim(),
              email: form.email,
              password: form.password,
              phone: form.phone,
              role,
            })
          : await login(form.email, form.password);

        if (result.success) {
          navigate(HOME_BY_ROLE[result.role] || '/');
        } else {
          setError(result.message);
        }
      }
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const [heading, subheading] = HEADINGS[mode];

  // What goes under the heading
  let body;
  if (isReset && !token) {
    body = (
      <>
        <div className="lp-auth-error">
          This reset link is missing its token. Please request a new one.
        </div>
        <p className="lp-auth-switch">
          <Link to="/forgot-password">Request a new link</Link>
        </p>
      </>
    );
  } else if (isForgot && done) {
    body = (
      <>
        <div className="lp-auth-success">
          If an account exists for <strong>{form.email}</strong>, a reset link has been sent. It
          works for 30 minutes.
        </div>
        <p className="lp-auth-switch">
          <Link to="/login">Back to log in</Link>
        </p>
      </>
    );
  } else if (isReset && done) {
    body = (
      <>
        <div className="lp-auth-success">
          Your password has been reset. You can now log in with it.
        </div>
        <button
          type="button"
          className="lp-btn lp-btn-primary lp-btn-block"
          onClick={() => navigate('/login')}
        >
          Go to log in
        </button>
      </>
    );
  } else {
    body = (
      <>
        {hasRoleToggle && (
          <div className="lp-role-toggle">
            <button
              type="button"
              className={role === 'CUSTOMER' ? 'lp-active' : ''}
              onClick={() => setRole('CUSTOMER')}
            >
              I’m a customer
            </button>
            <button
              type="button"
              className={role === 'PROVIDER' ? 'lp-active' : ''}
              onClick={() => setRole('PROVIDER')}
            >
              I’m a professional
            </button>
          </div>
        )}

        {error && <div className="lp-auth-error">{error}</div>}
        {isRegister && role === 'PROVIDER' && (
          <div className="lp-auth-note">
            Professional accounts need admin approval before you can list services.
          </div>
        )}

        <form className="lp-form-stack" onSubmit={handleSubmit}>
          {isRegister && (
            <div className="lp-form-row">
              <label>
                First name
                <input
                  required
                  autoFocus
                  placeholder="Sahan"
                  value={form.firstName}
                  onChange={update('firstName')}
                />
              </label>
              <label>
                Last name
                <input
                  required
                  placeholder="Perera"
                  value={form.lastName}
                  onChange={update('lastName')}
                />
              </label>
            </div>
          )}

          {!isReset && (
            <label>
              Email address
              <input
                required
                autoFocus={!isRegister}
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={update('email')}
              />
            </label>
          )}

          {isRegister && (
            <label>
              Phone number
              <input
                required
                type="tel"
                placeholder="077 123 4567"
                value={form.phone}
                onChange={update('phone')}
              />
            </label>
          )}

          {!isForgot && (
            <label>
              {isReset ? 'New password' : 'Password'}
              <input
                required
                autoFocus={isReset}
                type="password"
                autoComplete={isReset || isRegister ? 'new-password' : 'current-password'}
                minLength={isRegister || isReset ? 6 : undefined}
                placeholder={
                  isRegister || isReset ? 'At least 6 characters' : 'Enter your password'
                }
                value={form.password}
                onChange={update('password')}
              />
            </label>
          )}

          {isReset && (
            <label>
              Confirm new password
              <input
                required
                type="password"
                autoComplete="new-password"
                minLength={6}
                placeholder="Type it again"
                value={form.confirm}
                onChange={update('confirm')}
              />
            </label>
          )}

          {mode === 'login' && (
            <Link to="/forgot-password" className="lp-text-button lp-forgot">
              Forgot password?
            </Link>
          )}

          <button type="submit" className="lp-btn lp-btn-primary lp-btn-block" disabled={loading}>
            {loading
              ? isForgot
                ? 'Sending…'
                : isReset
                  ? 'Saving…'
                  : isRegister
                    ? 'Creating account…'
                    : 'Signing in…'
              : isForgot
                ? 'Send reset link'
                : isReset
                  ? 'Reset password'
                  : isRegister
                    ? 'Create account'
                    : 'Sign in'}
          </button>
        </form>

        {isForgot || isReset ? (
          <p className="lp-auth-switch">
            <Link to="/login">Back to log in</Link>
          </p>
        ) : (
          <p className="lp-auth-switch">
            {isRegister ? 'Already have an account?' : 'New to FixMate?'}{' '}
            <Link to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Sign in' : 'Create account'}
            </Link>
          </p>
        )}
      </>
    );
  }

  return (
    <div className="lp-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="lp-auth-modal" role="dialog" aria-modal="true">
        <button type="button" className="lp-modal-close" aria-label="Close" onClick={close}>
          <Icon name="close" />
        </button>

        <div className="lp-logo">
          <span>
            <Icon name="tool" size={20} />
          </span>
          FixMate
        </div>

        <div className="lp-auth-heading">
          <h2>{heading}</h2>
          <p>{subheading}</p>
        </div>

        {body}
      </div>
    </div>
  );
}