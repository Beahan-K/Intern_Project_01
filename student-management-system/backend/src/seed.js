import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';
import { connectDB, disconnectDB } from './config/db.js';
import { User } from './models/User.js';
import { Student } from './models/Student.js';

const SAMPLE_STUDENTS = [
  {
    studentCode: 'STU-2026-1001',
    fullName: 'Aarav Patel',
    email: 'aarav.patel@university.edu',
    phone: '+1 (555) 234-5601',
    department: 'Computer Science',
    year: 3,
    gpa: 3.88,
    status: 'Active',
    enrollmentDate: '2024-09-01',
    address: '412 Oakridge Ave, San Jose, CA',
  },
  {
    studentCode: 'STU-2026-1002',
    fullName: 'Maya Lin',
    email: 'maya.lin@university.edu',
    phone: '+1 (555) 234-5602',
    department: 'Data Science',
    year: 2,
    gpa: 3.92,
    status: 'Active',
    enrollmentDate: '2025-09-01',
    address: '89 Cedar St, Austin, TX',
  },
  {
    studentCode: 'STU-2026-1003',
    fullName: 'Liam O’Connor',
    email: 'liam.oconnor@university.edu',
    phone: '+1 (555) 234-5603',
    department: 'Electrical Engineering',
    year: 4,
    gpa: 3.45,
    status: 'Active',
    enrollmentDate: '2023-09-01',
    address: '720 Pinehurst Blvd, Seattle, WA',
  },
  {
    studentCode: 'STU-2026-1004',
    fullName: 'Sofia Rodriguez',
    email: 'sofia.rodriguez@university.edu',
    phone: '+1 (555) 234-5604',
    department: 'Business Administration',
    year: 4,
    gpa: 3.74,
    status: 'Graduated',
    enrollmentDate: '2022-09-01',
    address: '155 Maple Ln, Boston, MA',
  },
  {
    studentCode: 'STU-2026-1005',
    fullName: 'Noah Kim',
    email: 'noah.kim@university.edu',
    phone: '+1 (555) 234-5605',
    department: 'Mathematics',
    year: 1,
    gpa: 2.35,
    status: 'Probation',
    enrollmentDate: '2026-01-15',
    address: '302 Elmwood Dr, Chicago, IL',
  },
  {
    studentCode: 'STU-2026-1006',
    fullName: 'Zara Hassan',
    email: 'zara.hassan@university.edu',
    phone: '+1 (555) 234-5606',
    department: 'Computer Science',
    year: 2,
    gpa: 3.67,
    status: 'Active',
    enrollmentDate: '2025-09-01',
    address: '910 Birch Ct, Denver, CO',
  },
  {
    studentCode: 'STU-2026-1007',
    fullName: 'Ethan Brooks',
    email: 'ethan.brooks@university.edu',
    phone: '+1 (555) 234-5607',
    department: 'Mechanical Engineering',
    year: 3,
    gpa: 3.12,
    status: 'Inactive',
    enrollmentDate: '2024-09-01',
    address: '45 Willow Way, Portland, OR',
  },
  {
    studentCode: 'STU-2026-1008',
    fullName: 'Priya Nair',
    email: 'priya.nair@university.edu',
    phone: '+1 (555) 234-5608',
    department: 'Biology',
    year: 3,
    gpa: 3.81,
    status: 'Active',
    enrollmentDate: '2024-09-01',
    address: '618 Sycamore Rd, Atlanta, GA',
  },
];

export async function seedInitialData() {
  const existingCount = await Student.countDocuments();
  if (existingCount > 0) {
    return { seeded: false, count: existingCount };
  }

  let demoUser = await User.findOne({ email: 'demo.student@university.edu' });
  if (!demoUser) {
    const passwordHash = await bcrypt.hash('Student@123', 10);
    demoUser = await User.create({
      fullName: 'Demo Registrar',
      email: 'demo.student@university.edu',
      passwordHash,
      role: 'admin',
    });
  }

  const docs = SAMPLE_STUDENTS.map((item) => ({
    ...item,
    createdBy: demoUser._id,
  }));
  await Student.insertMany(docs);
  return { seeded: true, count: docs.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  connectDB()
    .then(async () => {
      const result = await seedInitialData();
      console.log('[Seed]', result);
      await disconnectDB();
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Seed Error]', err);
      process.exit(1);
    });
}
