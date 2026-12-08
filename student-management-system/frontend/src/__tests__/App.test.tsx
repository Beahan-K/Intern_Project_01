import { MemoryRouter } from 'react-router-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import App from '../App';

describe('Student Management Frontend', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders login page and navigates to student registration', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /sign in to scholarhub/i })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /complete student registration/i }));
    expect(screen.getByRole('heading', { name: /student registration/i })).toBeInTheDocument();
  });

  it('supports student registration and transitions to dashboard', async () => {
    const user = userEvent.setup();

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/auth/register') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            token: 'fake-jwt-token',
            user: {
              id: 'u1',
              fullName: 'Clara Oswald',
              email: 'clara@university.edu',
              role: 'student',
              studentProfile: 's1',
            },
            student: {
              id: 's1',
              studentCode: 'STU-2026-2222',
              fullName: 'Clara Oswald',
              email: 'clara@university.edu',
              phone: '',
              department: 'Computer Science',
              year: 1,
              gpa: 3.5,
              status: 'Active',
              enrollmentDate: '2026-12-08',
              address: '',
            },
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/students')) {
        return new Response(
          JSON.stringify({
            students: [
              {
                id: 's1',
                studentCode: 'STU-2026-2222',
                fullName: 'Clara Oswald',
                email: 'clara@university.edu',
                phone: '',
                department: 'Computer Science',
                year: 1,
                gpa: 3.5,
                status: 'Active',
                enrollmentDate: '2026-12-08',
                address: '',
              },
            ],
            pagination: { page: 1, limit: 8, total: 1, totalPages: 1 },
            stats: {
              totalStudents: 1,
              activeStudents: 1,
              probationStudents: 0,
              graduatedStudents: 0,
              averageGpa: 3.5,
              departmentCount: 1,
              departmentBreakdown: [{ department: 'Computer Science', count: 1, avgGpa: 3.5 }],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/register']}>
        <App />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/full name/i), 'Clara Oswald');
    await user.type(screen.getByLabelText(/email address/i), 'clara@university.edu');
    await user.type(screen.getByLabelText(/^password/i), 'SecurePass123!');
    await user.click(screen.getByRole('button', { name: /create student account/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /student management dashboard/i })
      ).toBeInTheDocument();
      expect(screen.getAllByText('STU-2026-2222').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('clara@university.edu')).toBeInTheDocument();
    });
  });

  it('allows adding, searching, editing, and deleting a student on the dashboard', async () => {
    const user = userEvent.setup();
    localStorage.setItem('scholarhub_auth_token', 'fake-jwt-token');

    let studentsDb = [
      {
        id: 's1',
        studentCode: 'STU-2026-1001',
        fullName: 'Aarav Patel',
        email: 'aarav@university.edu',
        phone: '555-1001',
        department: 'Computer Science',
        year: 3,
        gpa: 3.88,
        status: 'Active',
        enrollmentDate: '2024-09-01',
        address: '',
      },
    ];

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            user: {
              id: 'u1',
              fullName: 'Demo Registrar',
              email: 'demo@university.edu',
              role: 'admin',
              studentProfile: null,
            },
            student: null,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/students') && (!init?.method || init.method === 'GET')) {
        const parsed = new URL(url, 'http://localhost');
        const q = (parsed.searchParams.get('search') || '').toLowerCase();
        const filtered = q
          ? studentsDb.filter(
              (s) =>
                s.fullName.toLowerCase().includes(q) ||
                s.studentCode.toLowerCase().includes(q)
            )
          : studentsDb;
        return new Response(
          JSON.stringify({
            students: filtered,
            pagination: { page: 1, limit: 8, total: filtered.length, totalPages: 1 },
            stats: {
              totalStudents: studentsDb.length,
              activeStudents: studentsDb.filter((s) => s.status === 'Active').length,
              probationStudents: 0,
              graduatedStudents: 0,
              averageGpa: 3.8,
              departmentCount: 1,
              departmentBreakdown: [
                { department: 'Computer Science', count: studentsDb.length, avgGpa: 3.8 },
              ],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.endsWith('/api/students') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body));
        const created = {
          id: 's2',
          studentCode: body.studentCode || 'STU-2026-2002',
          fullName: body.fullName,
          email: body.email,
          phone: body.phone || '',
          department: body.department,
          year: body.year,
          gpa: body.gpa,
          status: body.status,
          enrollmentDate: body.enrollmentDate || '2026-12-08',
          address: body.address || '',
        };
        studentsDb = [created, ...studentsDb];
        return new Response(JSON.stringify({ student: created }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/students/s2') && init?.method === 'PUT') {
        const body = JSON.parse(String(init.body));
        studentsDb = studentsDb.map((s) => (s.id === 's2' ? { ...s, ...body } : s));
        const updated = studentsDb.find((s) => s.id === 's2');
        return new Response(JSON.stringify({ student: updated }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/students/s2') && init?.method === 'DELETE') {
        studentsDb = studentsDb.filter((s) => s.id !== 's2');
        return new Response(JSON.stringify({ message: 'Deleted', id: 's2' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Aarav Patel')).toBeInTheDocument();
    });

    // Add student
    await user.click(screen.getByRole('button', { name: /add student/i }));
    await user.type(screen.getByLabelText(/full name/i), 'Maya Lin');
    await user.type(screen.getByLabelText(/email address/i), 'maya@university.edu');
    await user.click(screen.getByRole('button', { name: /save student/i }));

    await waitFor(() => {
      expect(screen.getByText('Maya Lin')).toBeInTheDocument();
    });

    // Search student
    const searchInput = screen.getByPlaceholderText(/search by name/i);
    await user.type(searchInput, 'Maya');
    await waitFor(() => {
      expect(screen.queryByText('Aarav Patel')).not.toBeInTheDocument();
      expect(screen.getByText('Maya Lin')).toBeInTheDocument();
    });

    // Edit student
    await user.click(screen.getByRole('button', { name: /edit maya lin/i }));
    const nameInput = screen.getByLabelText(/full name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Maya Lin-Chen');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(screen.getByText('Maya Lin-Chen')).toBeInTheDocument();
    });

    // Delete student
    await user.click(screen.getByRole('button', { name: /delete maya lin-chen/i }));
    await user.click(screen.getByRole('button', { name: /delete student/i }));

    await waitFor(() => {
      expect(screen.queryByText('Maya Lin-Chen')).not.toBeInTheDocument();
    });
  });

  it('validates login form, toggles password visibility, and signs in with demo credentials', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/auth/login') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            token: 'demo-token',
            user: {
              id: 'u1',
              fullName: 'Demo Registrar',
              email: 'demo.student@university.edu',
              role: 'admin',
              studentProfile: null,
            },
            student: null,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/students')) {
        return new Response(
          JSON.stringify({
            students: [],
            pagination: { page: 1, limit: 8, total: 0, totalPages: 1 },
            stats: {
              totalStudents: 0,
              activeStudents: 0,
              probationStudents: 0,
              graduatedStudents: 0,
              averageGpa: 0,
              departmentCount: 0,
              departmentBreakdown: [],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>
    );

    // Submit empty form shows validation error
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();

    // Toggle password visibility
    const passwordInput = screen.getByLabelText(/^password/i) as HTMLInputElement;
    expect(passwordInput.type).toBe('password');
    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput.type).toBe('text');

    // Fill demo credentials and submit
    await user.click(screen.getByRole('button', { name: /fill demo registrar credentials/i }));
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /student management dashboard/i })
      ).toBeInTheDocument();
    });

    // Sign out returns to login page
    await user.click(screen.getByRole('button', { name: /sign out/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /sign in to scholarhub/i })).toBeInTheDocument();
    });
  });
});
