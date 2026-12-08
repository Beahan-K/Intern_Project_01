export const DEPARTMENTS = [
  'Computer Science',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Business Administration',
  'Mathematics',
  'Biology',
  'Psychology',
  'Data Science',
] as const;

export const STUDENT_STATUSES = ['Active', 'Probation', 'Graduated', 'Inactive'] as const;

export type StudentStatus = (typeof STUDENT_STATUSES)[number];
export type Department = (typeof DEPARTMENTS)[number];

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: 'student' | 'admin';
  studentProfile: string | null;
  createdAt?: string;
}

export interface Student {
  id: string;
  studentCode: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  year: number;
  gpa: number;
  status: StudentStatus;
  enrollmentDate: string;
  address: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DepartmentStat {
  department: string;
  count: number;
  avgGpa: number;
}

export interface DashboardStats {
  totalStudents: number;
  activeStudents: number;
  probationStudents: number;
  graduatedStudents: number;
  averageGpa: number;
  departmentCount: number;
  departmentBreakdown: DepartmentStat[];
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface StudentsListResponse {
  students: Student[];
  pagination: Pagination;
  stats: DashboardStats;
}

export interface AuthResponse {
  token: string;
  user: User;
  student: Student | null;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  studentCode?: string;
  department: string;
  year: number;
  phone?: string;
  address?: string;
}

export interface StudentPayload {
  studentCode?: string;
  fullName: string;
  email: string;
  phone?: string;
  department: string;
  year: number;
  gpa: number;
  status: StudentStatus;
  enrollmentDate?: string;
  address?: string;
}
