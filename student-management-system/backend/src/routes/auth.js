import express from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Student, DEPARTMENTS } from '../models/Student.js';
import { signAuthToken } from '../utils/jwt.js';
import { generateUniqueStudentCode } from '../utils/studentHelpers.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * POST /api/auth/register
 * Registers a student account and creates/links the corresponding Student record.
 */
router.post('/register', async (req, res, next) => {
  try {
    const {
      fullName,
      email,
      password,
      studentCode,
      department = 'Computer Science',
      year = 1,
      phone = '',
      address = '',
    } = req.body || {};

    const cleanName = typeof fullName === 'string' ? fullName.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    const details = {};
    if (cleanName.length < 2) {
      details.fullName = 'Full name must be at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      details.email = 'Please enter a valid email address.';
    }
    if (rawPassword.length < 8) {
      details.password = 'Password must be at least 8 characters long.';
    }
    if (department && !DEPARTMENTS.includes(department)) {
      details.department = 'Please select a valid department.';
    }
    const parsedYear = Number(year);
    if (!Number.isInteger(parsedYear) || parsedYear < 1 || parsedYear > 6) {
      details.year = 'Academic year must be an integer between 1 and 6.';
    }

    if (Object.keys(details).length > 0) {
      return res.status(400).json({
        error: Object.values(details)[0],
        details,
      });
    }

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(409).json({
        error: 'An account with this email already exists.',
        details: { email: 'An account with this email already exists.' },
      });
    }

    const normalizedCode =
      typeof studentCode === 'string' && studentCode.trim()
        ? studentCode.trim().toUpperCase()
        : await generateUniqueStudentCode();

    let existingStudent = await Student.findOne({ email: cleanEmail });
    if (!existingStudent) {
      const codeTaken = await Student.exists({ studentCode: normalizedCode });
      if (codeTaken) {
        return res.status(409).json({
          error: 'A student with this Student ID code already exists.',
          details: { studentCode: 'This Student ID code is already in use.' },
        });
      }
    }

    const passwordHash = await bcrypt.hash(rawPassword, 10);
    const user = new User({
      fullName: cleanName,
      email: cleanEmail,
      passwordHash,
      role: 'student',
    });

    if (existingStudent) {
      existingStudent.userId = user._id;
      if (!existingStudent.fullName) existingStudent.fullName = cleanName;
      await existingStudent.save();
    } else {
      existingStudent = await Student.create({
        studentCode: normalizedCode,
        fullName: cleanName,
        email: cleanEmail,
        phone: typeof phone === 'string' ? phone.trim() : '',
        department,
        year: parsedYear,
        gpa: 3.5,
        status: 'Active',
        address: typeof address === 'string' ? address.trim() : '',
        userId: user._id,
        createdBy: user._id,
      });
    }

    user.studentProfile = existingStudent._id;
    await user.save();

    const token = signAuthToken(user);
    return res.status(201).json({
      token,
      user: user.toSafeObject(),
      student: existingStudent.toClientJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/auth/login
 * Authenticates a user by email and password and issues a JWT.
 */
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    if (!cleanEmail || !rawPassword) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: cleanEmail })
      .select('+passwordHash')
      .populate('studentProfile');

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(rawPassword, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signAuthToken(user);
    return res.json({
      token,
      user: user.toSafeObject(),
      student: user.studentProfile ? user.studentProfile.toClientJSON() : null,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile.
 */
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate('studentProfile');
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    return res.json({
      user: user.toSafeObject(),
      student: user.studentProfile ? user.studentProfile.toClientJSON() : null,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
