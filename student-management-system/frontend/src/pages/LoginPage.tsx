import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../api/client';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validateField(field: 'email' | 'password', value: string) {
    if (field === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
      return 'Please enter a valid email address.';
    }
    if (field === 'password' && value.length === 0) {
      return 'Password is required.';
    }
    return '';
  }

  function handleBlur(field: 'email' | 'password') {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const value = field === 'email' ? email : password;
    const msg = validateField(field, value);
    setErrors((prev) => {
      const next = { ...prev };
      if (msg) next[field] = msg;
      else delete next[field];
      return next;
    });
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setServerError('');

    const nextErrors: Record<string, string> = {};
    const emailErr = validateField('email', email);
    const passErr = validateField('password', password);
    if (emailErr) nextErrors.email = emailErr;
    if (passErr) nextErrors.password = passErr;

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setTouched({ email: true, password: true });
      const firstField = Object.keys(nextErrors)[0];
      const el = e.currentTarget.elements.namedItem(firstField) as HTMLElement | null;
      el?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/dashboard');
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError('Unable to sign in right now. Please check your connection.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemoCredentials() {
    setEmail('demo.student@university.edu');
    setPassword('Student@123');
    setErrors({});
    setServerError('');
  }

  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="login-heading">
        <div className="auth-header">
          <h1 id="login-heading">Sign in to ScholarHub</h1>
          <p className="auth-subtitle">
            Access the student directory, enrollment analytics, and profile management.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {serverError && (
            <div className="form-alert form-alert-error" role="alert">
              {serverError}
            </div>
          )}

          <div className="form-field">
            <label htmlFor="login-email">
              Email address <span aria-hidden="true">*</span>
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              required
              value={email}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-err' : undefined}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) {
                  const msg = validateField('email', e.target.value);
                  setErrors((prev) => ({ ...prev, email: msg }));
                }
              }}
              onBlur={() => handleBlur('email')}
            />
            {errors.email && touched.email && (
              <span id="login-email-err" className="field-error" role="alert">
                {errors.email}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="login-password">
              Password <span aria-hidden="true">*</span>
            </label>
            <div className="password-input-wrap">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                enterKeyHint="done"
                required
                value={password}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'login-password-err' : undefined}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) {
                    const msg = validateField('password', e.target.value);
                    setErrors((prev) => ({ ...prev, password: msg }));
                  }
                }}
                onBlur={() => handleBlur('password')}
              />
              <button
                type="button"
                className="password-toggle-btn"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
            {errors.password && touched.password && (
              <span id="login-password-err" className="field-error" role="alert">
                {errors.password}
              </span>
            )}
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            <LogIn size={18} aria-hidden="true" />
            <span>{submitting ? 'Signing in…' : 'Sign In'}</span>
          </button>
        </form>

        <div className="demo-helper">
          <p className="demo-helper-text">
            Want to explore seeded records?
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm btn-block"
            onClick={fillDemoCredentials}
          >
            Fill Demo Registrar Credentials
          </button>
        </div>

        <p className="auth-footer">
          New student? <Link to="/register">Complete student registration</Link>
        </p>
      </section>
    </main>
  );
}
