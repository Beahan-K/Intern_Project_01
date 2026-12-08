import express from 'express';
import mongoose from 'mongoose';
import { Student, DEPARTMENTS, STUDENT_STATUSES } from '../models/Student.js';
import { requireAuth } from '../middleware/auth.js';
import { escapeRegex, generateUniqueStudentCode } from '../utils/studentHelpers.js';

const router = express.Router();

const ALLOWED_SORT_FIELDS = new Set([
  'createdAt',
  'fullName',
  'studentCode',
  'gpa',
  'year',
  'enrollmentDate',
  'department',
  'status',
]);

function validateStudentPayload(body, { isUpdate = false } = {}) {
  const details = {};
  const data = {};

  if (!isUpdate || body.fullName !== undefined) {
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    if (fullName.length < 2 || fullName.length > 100) {
      details.fullName = 'Full name must be between 2 and 100 characters.';
    } else {
      data.fullName = fullName;
    }
  }

  if (!isUpdate || body.email !== undefined) {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      details.email = 'Please enter a valid email address.';
    } else {
      data.email = email;
    }
  }

  if (body.studentCode !== undefined && String(body.studentCode).trim() !== '') {
    const code = String(body.studentCode).trim().toUpperCase();
    if (code.length < 3 || code.length > 24) {
      details.studentCode = 'Student ID code must be between 3 and 24 characters.';
    } else {
      data.studentCode = code;
    }
  }

  if (!isUpdate || body.department !== undefined) {
    const department = body.department || 'Computer Science';
    if (!DEPARTMENTS.includes(department)) {
      details.department = 'Please choose a valid department.';
    } else {
      data.department = department;
    }
  }

  if (!isUpdate || body.year !== undefined) {
    const year = Number(body.year ?? 1);
    if (!Number.isInteger(year) || year < 1 || year > 6) {
      details.year = 'Academic year must be between 1 and 6.';
    } else {
      data.year = year;
    }
  }

  if (!isUpdate || body.gpa !== undefined) {
    const gpa = body.gpa === '' || body.gpa === null || body.gpa === undefined ? 3.5 : Number(body.gpa);
    if (Number.isNaN(gpa) || gpa < 0 || gpa > 4) {
      details.gpa = 'GPA must be a number between 0.0 and 4.0.';
    } else {
      data.gpa = Math.round(gpa * 100) / 100;
    }
  }

  if (!isUpdate || body.status !== undefined) {
    const status = body.status || 'Active';
    if (!STUDENT_STATUSES.includes(status)) {
      details.status = 'Please choose a valid status.';
    } else {
      data.status = status;
    }
  }

  if (body.phone !== undefined) {
    data.phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  }

  if (body.address !== undefined) {
    data.address = typeof body.address === 'string' ? body.address.trim() : '';
  }

  if (body.enrollmentDate !== undefined && body.enrollmentDate !== '') {
    const parsed = new Date(body.enrollmentDate);
    if (Number.isNaN(parsed.getTime())) {
      details.enrollmentDate = 'Please provide a valid enrollment date.';
    } else {
      data.enrollmentDate = parsed;
    }
  }

  return { details, data };
}

async function computeDashboardStats() {
  const [summary] = await Student.aggregate([
    {
      $group: {
        _id: null,
        totalStudents: { $sum: 1 },
        activeStudents: {
          $sum: { $cond: [{ $eq: ['$status', 'Active'] }, 1, 0] },
        },
        probationStudents: {
          $sum: { $cond: [{ $eq: ['$status', 'Probation'] }, 1, 0] },
        },
        graduatedStudents: {
          $sum: { $cond: [{ $eq: ['$status', 'Graduated'] }, 1, 0] },
        },
        averageGpa: { $avg: '$gpa' },
      },
    },
  ]);

  const departmentBreakdown = await Student.aggregate([
    {
      $group: {
        _id: '$department',
        count: { $sum: 1 },
        avgGpa: { $avg: '$gpa' },
      },
    },
    { $sort: { count: -1, _id: 1 } },
    {
      $project: {
        _id: 0,
        department: '$_id',
        count: 1,
        avgGpa: { $round: ['$avgGpa', 2] },
      },
    },
  ]);

  return {
    totalStudents: summary?.totalStudents || 0,
    activeStudents: summary?.activeStudents || 0,
    probationStudents: summary?.probationStudents || 0,
    graduatedStudents: summary?.graduatedStudents || 0,
    averageGpa: summary?.averageGpa ? Math.round(summary.averageGpa * 100) / 100 : 0,
    departmentCount: departmentBreakdown.length,
    departmentBreakdown,
  };
}

// Protect all student management routes
router.use(requireAuth);

/**
 * GET /api/students/meta
 * Returns supported departments and statuses.
 */
router.get('/meta', (_req, res) => {
  return res.json({
    departments: DEPARTMENTS,
    statuses: STUDENT_STATUSES,
  });
});

/**
 * GET /api/students
 * Lists students with search, filtering, sorting, pagination, and dashboard stats.
 */
router.get('/', async (req, res, next) => {
  try {
    const {
      search = '',
      department = '',
      status = '',
      year = '',
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = '1',
      limit = '10',
    } = req.query;

    const filter = {};
    const trimmedSearch = String(search).trim();
    if (trimmedSearch) {
      const pattern = new RegExp(escapeRegex(trimmedSearch), 'i');
      filter.$or = [
        { fullName: pattern },
        { email: pattern },
        { studentCode: pattern },
        { department: pattern },
        { phone: pattern },
      ];
    }

    if (department && department !== 'all') {
      filter.department = String(department);
    }

    if (status && status !== 'all') {
      filter.status = String(status);
    }

    if (year && year !== 'all') {
      const parsedYear = Number(year);
      if (Number.isInteger(parsedYear)) {
        filter.year = parsedYear;
      }
    }

    const safeSortField = ALLOWED_SORT_FIELDS.has(String(sortBy)) ? String(sortBy) : 'createdAt';
    const safeSortDir = String(sortOrder).toLowerCase() === 'asc' ? 1 : -1;

    const pageNum = Math.max(1, Number.parseInt(String(page), 10) || 1);
    const limitNum = Math.min(100, Math.max(1, Number.parseInt(String(limit), 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [items, total, stats] = await Promise.all([
      Student.find(filter)
        .sort({ [safeSortField]: safeSortDir, _id: -1 })
        .skip(skip)
        .limit(limitNum),
      Student.countDocuments(filter),
      computeDashboardStats(),
    ]);

    return res.json({
      students: items.map((item) => item.toClientJSON()),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
      stats,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/students/:id
 * Fetches a single student by ID.
 */
router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid student ID format.' });
    }

    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    return res.json({ student: student.toClientJSON() });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/students
 * Adds a new student record.
 */
router.post('/', async (req, res, next) => {
  try {
    const { details, data } = validateStudentPayload(req.body || {}, { isUpdate: false });
    if (Object.keys(details).length > 0) {
      return res.status(400).json({
        error: Object.values(details)[0],
        details,
      });
    }

    if (!data.studentCode) {
      data.studentCode = await generateUniqueStudentCode();
    }

    data.createdBy = req.user._id;
    const student = await Student.create(data);

    return res.status(201).json({ student: student.toClientJSON() });
  } catch (err) {
    return next(err);
  }
});

/**
 * PUT /api/students/:id
 * Updates an existing student record.
 */
router.put('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid student ID format.' });
    }

    const { details, data } = validateStudentPayload(req.body || {}, { isUpdate: true });
    if (Object.keys(details).length > 0) {
      return res.status(400).json({
        error: Object.values(details)[0],
        details,
      });
    }

    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { $set: data },
      { new: true, runValidators: true }
    );

    if (!student) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    return res.json({ student: student.toClientJSON() });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/students/:id
 * Deletes a student record.
 */
router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid student ID format.' });
    }

    const deleted = await Student.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    return res.json({
      message: 'Student deleted successfully.',
      id: deleted._id.toString(),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
