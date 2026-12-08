import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../api/client';
import { DEPARTMENTS } from '../types';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState<string>(DEPARTMENTS[0]);
  const [year, setYear] = useState('1');
  const [phone, setPhone] = useState('');
  const [studentCode, setStudentCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validateField(field: string, value: string) {
    if (field === 'fullName' && value.trim().length < 2) {
      return 'Full name must be at least 2 characters.';
    }
    if (field === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
      return 'Please enter a valid email address.';
    }
    if (field === 'password' && value.length < 8) {
      return 'Password must be at least 8 characters long.';
    }
    if (field === 'studentCode' && value.trim().length > 0 && value.trim().length < 3) {
      return 'Student ID code must be at least 3 characters.';
    }
    return '';
  }

  function handleBlur(field: string, value: string) {
    setTouched((prev) => ({ ...prev, [field]: true }));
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
    for (const [k, v] of Object.entries({ fullName, email, password, studentCode })) {
      const msg = validateField(k, v);
      if (msg) nextErrors[k] = msg;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setTouched({ fullName: true, email: true, password: true, studentCode: true });
      const firstField = Object.keys(nextErrors)[0];
      const el = e.currentTarget.elements.namedItem(firstField) as HTMLElement | null;
      el?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        department,
        year: Number(year),
        phone: phone.trim() || undefined,
        studentCode: studentCode.trim() ? studentCode.trim().toUpperCase() : undefined,
      });
      navigate('/dashboard');
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
        if (err.details) {
          setErrors((prev) => ({ ...prev, ...err.details }));
        }
      } else {
        setServerError('Registration failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card auth-card-wide" aria-labelledby="register-heading">
        <div className="auth-header">
          <h1 id="register-heading">Student Registration</h1>
          <p className="auth-subtitle">
            Create your student account to enroll in the directory and access the dashboard.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {serverError && (
            <div className="form-alert form-alert-error" role="alert">
              {serverError}
            </div>
          )}

          <div className="form-grid">
            <div className="form-field form-field-full">
              <label htmlFor="reg-fullName">
                Full name <span aria-hidden="true">*</span>
              </label>
              <input
                id="reg-fullName"
                name="fullName"
                type="text"
                autoComplete="name"
                enterKeyHint="next"
                required
                value={fullName}
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={errors.fullName ? 'reg-fullName-err' : undefined}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.fullName) handleBlur('fullName', e.target.value);
                }}
                onBlur={() => handleBlur('fullName', fullName)}
              />
              {errors.fullName && (touched.fullName || serverError) && (
                <span id="reg-fullName-err" className="field-error" role="alert">
                  {errors.fullName}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="reg-email">
                Email address <span aria-hidden="true">*</span>
              </label>
              <input
                id="reg-email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="next"
                required
                value={email}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'reg-email-err' : undefined}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) handleBlur('email', e.target.value);
                }}
                onBlur={() => handleBlur('email', email)}
              />
              {errors.email && (touched.email || serverError) && (
                <span id="reg-email-err" className="field-error" role="alert">
                  {errors.email}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="reg-password">
                Password <span aria-hidden="true">*</span>
              </label>
              <div className="password-input-wrap">
                <input
                  id="reg-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={8}
                  enterKeyHint="next"
                  required
                  value={password}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password ? 'reg-password-err reg-password-hint' : 'reg-password-hint'
                  }
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) handleBlur('password', e.target.value);
                  }}
                  onBlur={() => handleBlur('password', password)}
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
              <span id="reg-password-hint" className="field-hint">
                Eight or more characters.
              </span>
              {errors.password && (touched.password || serverError) && (
                <span id="reg-password-err" className="field-error" role="alert">
                  {errors.password}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="reg-department">
                Department <span aria-hidden="true">*</span>
              </label>
              <select
                id="reg-department"
                name="department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="reg-year">
                Academic year <span aria-hidden="true">*</span>
              </label>
              <select
                id="reg-year"
                name="year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              >
                {[1, 2, 3, 4, 5, 6].map((y) => (
                  <option key={y} value={y}>
                    Year {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="reg-phone">Phone number</label>
              <input
                id="reg-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="reg-studentCode">Student ID code (optional)</label>
              <input
                id="reg-studentCode"
                name="studentCode"
                type="text"
                spellCheck={false}
                autoCapitalize="characters"
                placeholder="Auto-generated if blank"
                value={studentCode}
                aria-invalid={Boolean(errors.studentCode)}
                aria-describedby={errors.studentCode ? 'reg-studentCode-err' : undefined}
                onChange={(e) => setStudentCode(e.target.value)}
                onBlur={() => handleBlur('studentCode', studentCode)}
              />
              {errors.studentCode && (
                <span id="reg-studentCode-err" className="field-error" role="alert">
                  {errors.studentCode}
                </span>
              )}
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            <UserPlus size={18} aria-hidden="true" />
            <span>{submitting ? 'Creating account…' : 'Create Student Account'}</span>
          </button>
        </form>

        <p className="auth-footer">
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
