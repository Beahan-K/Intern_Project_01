import { Award, Building2, UserCheck, Users } from 'lucide-react';
import type { DashboardStats } from '../types';

interface StatsCardsProps {
  stats: DashboardStats;
}

export function StatsCards({ stats }: StatsCardsProps) {
  const activePercent =
    stats.totalStudents > 0
      ? Math.round((stats.activeStudents / stats.totalStudents) * 100)
      : 0;

  return (
    <section className="stats-grid" aria-label="Student enrollment summary">
      <article className="stat-card">
        <div className="stat-icon stat-icon-indigo" aria-hidden="true">
          <Users size={22} />
        </div>
        <div className="stat-content">
          <p className="stat-label">Total Students</p>
          <p className="stat-value">{stats.totalStudents}</p>
          <p className="stat-meta">{stats.graduatedStudents} graduated</p>
        </div>
      </article>

      <article className="stat-card">
        <div className="stat-icon stat-icon-emerald" aria-hidden="true">
          <UserCheck size={22} />
        </div>
        <div className="stat-content">
          <p className="stat-label">Active Enrollment</p>
          <p className="stat-value">{stats.activeStudents}</p>
          <p className="stat-meta">{activePercent}% of student body</p>
        </div>
      </article>

      <article className="stat-card">
        <div className="stat-icon stat-icon-amber" aria-hidden="true">
          <Award size={22} />
        </div>
        <div className="stat-content">
          <p className="stat-label">Average GPA</p>
          <p className="stat-value">{stats.averageGpa.toFixed(2)}</p>
          <p className="stat-meta">{stats.probationStudents} on probation</p>
        </div>
      </article>

      <article className="stat-card">
        <div className="stat-icon stat-icon-sky" aria-hidden="true">
          <Building2 size={22} />
        </div>
        <div className="stat-content">
          <p className="stat-label">Departments</p>
          <p className="stat-value">{stats.departmentCount}</p>
          <p className="stat-meta">Active academic programs</p>
        </div>
      </article>
    </section>
  );
}
