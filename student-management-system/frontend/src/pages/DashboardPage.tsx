import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, Plus, RotateCcw, Search } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  DEPARTMENTS,
  STUDENT_STATUSES,
  type DashboardStats,
  type Pagination,
  type Student,
  type StudentPayload,
} from '../types';
import { StatsCards } from '../components/StatsCards';
import { StudentTable } from '../components/StudentTable';
import { StudentFormModal } from '../components/StudentFormModal';
import { DeleteConfirmModal } from '../components/DeleteConfirmModal';

const EMPTY_STATS: DashboardStats = {
  totalStudents: 0,
  activeStudents: 0,
  probationStudents: 0,
  graduatedStudents: 0,
  averageGpa: 0,
  departmentCount: 0,
  departmentBreakdown: [],
};

const EMPTY_PAGINATION: Pagination = {
  page: 1,
  limit: 8,
  total: 0,
  totalPages: 1,
};

export function DashboardPage() {
  const { user, studentProfile } = useAuth();

  const [students, setStudents] = useState<Student[]>([]);
  const [stats, setStats] = useState<DashboardStats>(EMPTY_STATS);
  const [pagination, setPagination] = useState<Pagination>(EMPTY_PAGINATION);

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [statusAnnouncement, setStatusAnnouncement] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const res = await api.getStudents({
        search: appliedSearch,
        department: departmentFilter,
        status: statusFilter,
        year: yearFilter,
        sortBy,
        sortOrder,
        page,
        limit: 8,
      });
      setStudents(res.students);
      setStats(res.stats);
      setPagination(res.pagination);
    } catch (err) {
      if (err instanceof ApiError) {
        setFetchError(err.message);
      } else {
        setFetchError('Failed to load student records.');
      }
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, departmentFilter, statusFilter, yearFilter, sortBy, sortOrder, page]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  // Debounce live typing search while still keeping explicit submit support
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchInput.trim() !== appliedSearch) {
        setAppliedSearch(searchInput.trim());
        setPage(1);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput, appliedSearch]);

  function handleSearchSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAppliedSearch(searchInput.trim());
    setPage(1);
  }

  function handleResetFilters() {
    setSearchInput('');
    setAppliedSearch('');
    setDepartmentFilter('all');
    setStatusFilter('all');
    setYearFilter('all');
    setSortBy('createdAt');
    setSortOrder('desc');
    setPage(1);
  }

  function handleSort(field: string) {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  }

  function openAddModal() {
    setEditingStudent(null);
    setFormOpen(true);
  }

  function openEditModal(student: Student) {
    setEditingStudent(student);
    setFormOpen(true);
  }

  async function handleSaveStudent(payload: StudentPayload, studentId?: string) {
    if (studentId) {
      const res = await api.updateStudent(studentId, payload);
      setStatusAnnouncement(`Updated record for ${res.student.fullName}.`);
    } else {
      const res = await api.createStudent(payload);
      setStatusAnnouncement(`Added ${res.student.fullName} to the directory.`);
    }
    await loadStudents();
  }

  async function handleDeleteStudent(student: Student) {
    await api.deleteStudent(student.id);
    setDeletingStudent(null);
    setStatusAnnouncement(`Deleted record for ${student.fullName}.`);
    if (students.length === 1 && page > 1) {
      setPage((p) => p - 1);
    } else {
      await loadStudents();
    }
  }

  const maxDeptCount = Math.max(1, ...stats.departmentBreakdown.map((d) => d.count));

  return (
    <main className="dashboard-shell">
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Student Management Dashboard</h1>
          <p className="dashboard-subtitle">
            Welcome back, <strong>{user?.fullName}</strong>
            {studentProfile
              ? ` · ${studentProfile.department} (Year ${studentProfile.year})`
              : ' · Directory & Enrollment Overview'}
          </p>
        </div>

        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <Plus size={18} aria-hidden="true" />
          <span>Add Student</span>
        </button>
      </div>

      {statusAnnouncement && (
        <div className="toast-banner" role="status" aria-live="polite">
          <span>{statusAnnouncement}</span>
          <button
            type="button"
            className="toast-dismiss"
            aria-label="Dismiss notification"
            onClick={() => setStatusAnnouncement('')}
          >
            Dismiss
          </button>
        </div>
      )}

      <StatsCards stats={stats} />

      <div className="dashboard-workspace">
        <section className="directory-panel" aria-labelledby="students-directory-heading">
          <div className="panel-header">
            <div>
              <h2 id="students-directory-heading" className="panel-title">
                Student Directory
              </h2>
              <p className="panel-subtitle">
                Showing {students.length} of {pagination.total} matching records
              </p>
            </div>
          </div>

          <div role="search" className="search-toolbar">
            <form className="search-form" onSubmit={handleSearchSubmit}>
              <div className="search-input-group">
                <label htmlFor="student-search" className="visually-hidden">
                  Search students by name, ID, email, or department
                </label>
                <Search size={18} className="search-icon" aria-hidden="true" />
                <input
                  id="student-search"
                  name="search"
                  type="search"
                  enterKeyHint="search"
                  spellCheck={false}
                  placeholder="Search by name, ID, email, or department…"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </div>

              <div className="filter-group">
                <div className="filter-control">
                  <label htmlFor="filter-department" className="visually-hidden">
                    Filter by department
                  </label>
                  <select
                    id="filter-department"
                    value={departmentFilter}
                    onChange={(e) => {
                      setDepartmentFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="all">All departments</option>
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="filter-control">
                  <label htmlFor="filter-status" className="visually-hidden">
                    Filter by status
                  </label>
                  <select
                    id="filter-status"
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="all">All statuses</option>
                    {STUDENT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="filter-control">
                  <label htmlFor="filter-year" className="visually-hidden">
                    Filter by academic year
                  </label>
                  <select
                    id="filter-year"
                    value={yearFilter}
                    onChange={(e) => {
                      setYearFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="all">All years</option>
                    {[1, 2, 3, 4, 5, 6].map((y) => (
                      <option key={y} value={y}>
                        Year {y}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleResetFilters}
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </form>
          </div>

          {fetchError && (
            <div className="form-alert form-alert-error" role="alert">
              {fetchError}
            </div>
          )}

          <StudentTable
            students={students}
            isLoading={loading}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={handleSort}
            onEdit={openEditModal}
            onDelete={setDeletingStudent}
          />

          {pagination.totalPages > 1 && (
            <nav className="pagination-bar" aria-label="Student directory pagination">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={16} aria-hidden="true" />
                <span>Previous</span>
              </button>
              <span className="pagination-info">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              >
                <span>Next</span>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </nav>
          )}
        </section>

        <aside className="breakdown-panel" aria-labelledby="dept-breakdown-heading">
          <h2 id="dept-breakdown-heading" className="panel-title">
            Department Distribution
          </h2>
          <p className="panel-subtitle">Enrollment &amp; average GPA by program</p>

          {stats.departmentBreakdown.length === 0 ? (
            <p className="empty-breakdown">No enrollment data yet.</p>
          ) : (
            <ul className="dept-list">
              {stats.departmentBreakdown.map((dept) => {
                const widthPct = Math.round((dept.count / maxDeptCount) * 100);
                return (
                  <li key={dept.department} className="dept-item">
                    <div className="dept-row-top">
                      <span className="dept-name">{dept.department}</span>
                      <span className="dept-metrics">
                        {dept.count} · {dept.avgGpa.toFixed(2)} GPA
                      </span>
                    </div>
                    <div className="dept-bar-track" aria-hidden="true">
                      <div
                        className="dept-bar-fill"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>

      <StudentFormModal
        isOpen={formOpen}
        editingStudent={editingStudent}
        onClose={() => {
          setFormOpen(false);
          setEditingStudent(null);
        }}
        onSave={handleSaveStudent}
      />

      <DeleteConfirmModal
        student={deletingStudent}
        onCancel={() => setDeletingStudent(null)}
        onConfirm={handleDeleteStudent}
      />
    </main>
  );
}
