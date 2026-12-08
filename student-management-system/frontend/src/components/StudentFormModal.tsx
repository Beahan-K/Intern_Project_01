import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  DEPARTMENTS,
  STUDENT_STATUSES,
  type Student,
  type StudentPayload,
  type StudentStatus,
} from '../types';
import { ApiError } from '../api/client';

interface StudentFormModalProps {
  isOpen: boolean;
  editingStudent: Student | null;
  onClose: () => void;
  onSave: (payload: StudentPayload, studentId?: string) => Promise<void>;
}

interface FormState {
  fullName: string;
  email: string;
  studentCode: string;
  phone: string;
  department: string;
  year: string;
  gpa: string;
  status: StudentStatus;
  enrollmentDate: string;
  address: string;
}

function buildInitialState(student: Student | null): FormState {
  if (student) {
    return {
      fullName: student.fullName,
      email: student.email,
      studentCode: student.studentCode,
      phone: student.phone || '',
      department: student.department,
      year: String(student.year),
      gpa: String(student.gpa),
      status: student.status,
      enrollmentDate: student.enrollmentDate || '',
      address: student.address || '',
    };
  }
  return {
    fullName: '',
    email: '',
    studentCode: '',
    phone: '',
    department: DEPARTMENTS[0],
    year: '1',
    gpa: '3.50',
    status: 'Active',
    enrollmentDate: new Date().toISOString().split('T')[0],
    address: '',
  };
}

export function StudentFormModal({
  isOpen,
  editingStudent,
  onClose,
  onSave,
}: StudentFormModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);
  const headingId = useId();
  const [form, setForm] = useState<FormState>(() => buildInitialState(editingStudent));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [serverError, setServerError] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialState(editingStudent));
      setErrors({});
      setTouched({});
      setServerError('');
    }
  }, [isOpen, editingStudent]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (!isOpen && dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleNativeClose);
    return () => dialog.removeEventListener('close', handleNativeClose);
  }, [onClose]);

  function validateField(name: keyof FormState, value: string): string {
    if (name === 'fullName') {
      if (value.trim().length < 2) return 'Full name must be at least 2 characters.';
    }
    if (name === 'email') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
        return 'Please enter a valid email address.';
      }
    }
    if (name === 'studentCode' && value.trim().length > 0 && value.trim().length < 3) {
      return 'Student ID code must be at least 3 characters (or leave blank to auto-generate).';
    }
    if (name === 'gpa') {
      const n = Number(value);
      if (value.trim() === '' || Number.isNaN(n) || n < 0 || n > 4) {
        return 'GPA must be between 0.0 and 4.0.';
      }
    }
    return '';
  }

  function validateAll(state: FormState): Record<string, string> {
    const next: Record<string, string> = {};
    for (const key of ['fullName', 'email', 'studentCode', 'gpa'] as const) {
      const msg = validateField(key, state[key]);
      if (msg) next[key] = msg;
    }
    return next;
  }

  function handleChange<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      const msg = validateField(field, String(value));
      setErrors((prev) => {
        const copy = { ...prev };
        if (msg) copy[field] = msg;
        else delete copy[field];
        return copy;
      });
    }
  }

  function handleBlur(field: keyof FormState) {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const msg = validateField(field, String(form[field]));
    setErrors((prev) => {
      const copy = { ...prev };
      if (msg) copy[field] = msg;
      else delete copy[field];
      return copy;
    });
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setServerError('');
    const validationErrors = validateAll(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setTouched({ fullName: true, email: true, studentCode: true, gpa: true });
      const firstInvalidKey = Object.keys(validationErrors)[0];
      const el = e.currentTarget.elements.namedItem(firstInvalidKey) as HTMLElement | null;
      el?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const payload: StudentPayload = {
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        studentCode: form.studentCode.trim() ? form.studentCode.trim().toUpperCase() : undefined,
        phone: form.phone.trim(),
        department: form.department,
        year: Number(form.year),
        gpa: Number(form.gpa),
        status: form.status,
        enrollmentDate: form.enrollmentDate || undefined,
        address: form.address.trim(),
      };
      await onSave(payload, editingStudent?.id);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
        if (err.details) {
          setErrors((prev) => ({ ...prev, ...err.details }));
        }
      } else {
        setServerError('Failed to save student record. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  function isPointerOutside(clientX: number, clientY: number, dialog: HTMLDialogElement) {
    const r = dialog.getBoundingClientRect();
    return clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom;
  }

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby={headingId}
      {...({ closedby: 'any' } as Record<string, string>)}
      onPointerDown={(e) => {
        if (!('closedBy' in HTMLDialogElement.prototype) && dialogRef.current) {
          pressedOutsideRef.current = isPointerOutside(e.clientX, e.clientY, dialogRef.current);
        }
      }}
      onPointerUp={(e) => {
        if (
          !('closedBy' in HTMLDialogElement.prototype) &&
          dialogRef.current &&
          pressedOutsideRef.current &&
          isPointerOutside(e.clientX, e.clientY, dialogRef.current)
        ) {
          onClose();
        }
        pressedOutsideRef.current = false;
      }}
    >
      <div className="dialog-header">
        <h1 id={headingId} className="dialog-title">
          {editingStudent ? 'Edit Student Record' : 'Add New Student'}
        </h1>
        <button
          type="button"
          className="icon-close-btn"
          aria-label="Close modal"
          onClick={onClose}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <form className="dialog-form" onSubmit={handleSubmit} noValidate>
        {serverError && (
          <div className="form-alert form-alert-error" role="alert">
            {serverError}
          </div>
        )}

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="modal-fullName">
              Full name <span aria-hidden="true">*</span>
            </label>
            <input
              id="modal-fullName"
              name="fullName"
              type="text"
              autoFocus
              required
              autoComplete="name"
              value={form.fullName}
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? 'modal-fullName-err' : undefined}
              onChange={(e) => handleChange('fullName', e.target.value)}
              onBlur={() => handleBlur('fullName')}
            />
            {errors.fullName && (touched.fullName || serverError) && (
              <span id="modal-fullName-err" className="field-error" role="alert">
                {errors.fullName}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="modal-email">
              Email address <span aria-hidden="true">*</span>
            </label>
            <input
              id="modal-email"
              name="email"
              type="email"
              required
              spellCheck={false}
              autoComplete="email"
              value={form.email}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'modal-email-err' : undefined}
              onChange={(e) => handleChange('email', e.target.value)}
              onBlur={() => handleBlur('email')}
            />
            {errors.email && (touched.email || serverError) && (
              <span id="modal-email-err" className="field-error" role="alert">
                {errors.email}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="modal-studentCode">Student ID code</label>
            <input
              id="modal-studentCode"
              name="studentCode"
              type="text"
              spellCheck={false}
              autoCapitalize="characters"
              placeholder="Auto-generated if blank"
              value={form.studentCode}
              aria-invalid={Boolean(errors.studentCode)}
              aria-describedby={
                errors.studentCode ? 'modal-studentCode-err' : 'modal-studentCode-hint'
              }
              onChange={(e) => handleChange('studentCode', e.target.value)}
              onBlur={() => handleBlur('studentCode')}
            />
            <span id="modal-studentCode-hint" className="field-hint">
              Format: STU-2026-XXXX (optional on create)
            </span>
            {errors.studentCode && (
              <span id="modal-studentCode-err" className="field-error" role="alert">
                {errors.studentCode}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="modal-phone">Phone number</label>
            <input
              id="modal-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="modal-department">
              Department <span aria-hidden="true">*</span>
            </label>
            <select
              id="modal-department"
              name="department"
              value={form.department}
              onChange={(e) => handleChange('department', e.target.value)}
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="modal-year">
              Academic year <span aria-hidden="true">*</span>
            </label>
            <select
              id="modal-year"
              name="year"
              value={form.year}
              onChange={(e) => handleChange('year', e.target.value)}
            >
              {[1, 2, 3, 4, 5, 6].map((y) => (
                <option key={y} value={y}>
                  Year {y}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="modal-gpa">
              GPA (0.00 – 4.00) <span aria-hidden="true">*</span>
            </label>
            <input
              id="modal-gpa"
              name="gpa"
              type="number"
              step="0.01"
              min="0"
              max="4"
              required
              value={form.gpa}
              aria-invalid={Boolean(errors.gpa)}
              aria-describedby={errors.gpa ? 'modal-gpa-err' : undefined}
              onChange={(e) => handleChange('gpa', e.target.value)}
              onBlur={() => handleBlur('gpa')}
            />
            {errors.gpa && (
              <span id="modal-gpa-err" className="field-error" role="alert">
                {errors.gpa}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="modal-status">
              Enrollment status <span aria-hidden="true">*</span>
            </label>
            <select
              id="modal-status"
              name="status"
              value={form.status}
              onChange={(e) => handleChange('status', e.target.value as StudentStatus)}
            >
              {STUDENT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="modal-enrollmentDate">Enrollment date</label>
            <input
              id="modal-enrollmentDate"
              name="enrollmentDate"
              type="date"
              value={form.enrollmentDate}
              onChange={(e) => handleChange('enrollmentDate', e.target.value)}
            />
          </div>

          <div className="form-field form-field-full">
            <label htmlFor="modal-address">Address</label>
            <textarea
              id="modal-address"
              name="address"
              rows={2}
              maxLength={300}
              autoComplete="street-address"
              value={form.address}
              onChange={(e) => handleChange('address', e.target.value)}
            />
          </div>
        </div>

        <div className="dialog-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting
              ? 'Saving…'
              : editingStudent
                ? 'Save changes'
                : 'Save student'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
