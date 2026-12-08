import { ArrowUpDown, Pencil, Trash2 } from 'lucide-react';
import type { Student } from '../types';

interface StudentTableProps {
  students: Student[];
  isLoading: boolean;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  onSort: (field: string) => void;
  onEdit: (student: Student) => void;
  onDelete: (student: Student) => void;
}

const STATUS_BADGE_CLASS: Record<string, string> = {
  Active: 'badge badge-active',
  Probation: 'badge badge-probation',
  Graduated: 'badge badge-graduated',
  Inactive: 'badge badge-inactive',
};

export function StudentTable({
  students,
  isLoading,
  sortBy,
  sortOrder,
  onSort,
  onEdit,
  onDelete,
}: StudentTableProps) {
  function getAriaSort(field: string): 'ascending' | 'descending' | 'none' {
    if (sortBy !== field) return 'none';
    return sortOrder === 'asc' ? 'ascending' : 'descending';
  }

  if (isLoading && students.length === 0) {
    return (
      <div className="empty-state" role="status">
        Loading student records…
      </div>
    );
  }

  if (!isLoading && students.length === 0) {
    return (
      <div className="empty-state">
        <p className="empty-state-title">No matching students found</p>
        <p className="empty-state-subtitle">
          Try adjusting your search query or filters, or add a new student record.
        </p>
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby="students-directory-heading"
      className="table-wrapper"
    >
      <table className="students-table">
        <caption className="visually-hidden">
          Student directory with academic department, year, GPA, enrollment status, and actions
        </caption>
        <thead>
          <tr>
            <th scope="col" aria-sort={getAriaSort('fullName')}>
              <button
                type="button"
                className="sort-btn"
                onClick={() => onSort('fullName')}
              >
                <span>Student</span>
                <ArrowUpDown size={14} aria-hidden="true" />
              </button>
            </th>
            <th scope="col" aria-sort={getAriaSort('studentCode')}>
              <button
                type="button"
                className="sort-btn"
                onClick={() => onSort('studentCode')}
              >
                <span>Student ID</span>
                <ArrowUpDown size={14} aria-hidden="true" />
              </button>
            </th>
            <th scope="col">Email</th>
            <th scope="col" aria-sort={getAriaSort('department')}>
              <button
                type="button"
                className="sort-btn"
                onClick={() => onSort('department')}
              >
                <span>Department</span>
                <ArrowUpDown size={14} aria-hidden="true" />
              </button>
            </th>
            <th scope="col" aria-sort={getAriaSort('year')}>
              <button
                type="button"
                className="sort-btn"
                onClick={() => onSort('year')}
              >
                <span>Year</span>
                <ArrowUpDown size={14} aria-hidden="true" />
              </button>
            </th>
            <th scope="col" aria-sort={getAriaSort('gpa')}>
              <button
                type="button"
                className="sort-btn"
                onClick={() => onSort('gpa')}
              >
                <span>GPA</span>
                <ArrowUpDown size={14} aria-hidden="true" />
              </button>
            </th>
            <th scope="col" aria-sort={getAriaSort('status')}>
              <button
                type="button"
                className="sort-btn"
                onClick={() => onSort('status')}
              >
                <span>Status</span>
                <ArrowUpDown size={14} aria-hidden="true" />
              </button>
            </th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr key={student.id}>
              <th scope="row" className="student-name-cell">
                <span className="student-primary-name">{student.fullName}</span>
                {student.phone && <span className="student-subtext">{student.phone}</span>}
              </th>
              <td className="mono-cell">{student.studentCode}</td>
              <td>{student.email}</td>
              <td>{student.department}</td>
              <td>Year {student.year}</td>
              <td className="mono-cell">{student.gpa.toFixed(2)}</td>
              <td>
                <span className={STATUS_BADGE_CLASS[student.status] || 'badge'}>
                  {student.status}
                </span>
              </td>
              <td className="actions-cell">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  aria-label={`Edit ${student.fullName}`}
                  onClick={() => onEdit(student)}
                >
                  <Pencil size={15} aria-hidden="true" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-sm"
                  aria-label={`Delete ${student.fullName}`}
                  onClick={() => onDelete(student)}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
