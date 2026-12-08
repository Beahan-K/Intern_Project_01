import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Student } from '../src/models/Student.js';

let mongod;
let app;

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-secret-key';
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
});

beforeEach(async () => {
  await User.deleteMany({});
  await Student.deleteMany({});
});

describe('Auth & Student Registration API', () => {
  it('registers a student, creates a linked Student record, and issues a JWT', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        fullName: 'Alice Johnson',
        email: 'alice@university.edu',
        password: 'Password123!',
        department: 'Computer Science',
        year: 2,
        phone: '555-1234',
      });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('alice@university.edu');
    expect(res.body.student.fullName).toBe('Alice Johnson');
    expect(res.body.student.studentCode).toMatch(/^STU-/);
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('rejects duplicate registration emails with 409', async () => {
    await request(app).post('/api/auth/register').send({
      fullName: 'Alice Johnson',
      email: 'alice@university.edu',
      password: 'Password123!',
    });

    const dup = await request(app).post('/api/auth/register').send({
      fullName: 'Alice Clone',
      email: 'ALICE@university.edu',
      password: 'Password123!',
    });

    expect(dup.status).toBe(409);
    expect(dup.body.error).toMatch(/already exists/i);
  });

  it('logs in a registered user and retrieves /api/auth/me', async () => {
    await request(app).post('/api/auth/register').send({
      fullName: 'Bob Smith',
      email: 'bob@university.edu',
      password: 'Password123!',
      department: 'Data Science',
      year: 3,
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'bob@university.edu',
      password: 'Password123!',
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeTruthy();

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('bob@university.edu');
    expect(meRes.body.student.department).toBe('Data Science');
  });

  it('rejects invalid login password with 401', async () => {
    await request(app).post('/api/auth/register').send({
      fullName: 'Bob Smith',
      email: 'bob@university.edu',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'bob@university.edu',
      password: 'WrongPassword',
    });

    expect(res.status).toBe(401);
  });

  it('blocks unauthenticated requests to /api/students', async () => {
    const res = await request(app).get('/api/students');
    expect(res.status).toBe(401);
  });
});

describe('Student CRUD, Search & Stats API', () => {
  async function registerAndGetToken() {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Registrar User',
      email: 'registrar@university.edu',
      password: 'Password123!',
      department: 'Computer Science',
      year: 1,
    });
    return res.body.token;
  }

  it('creates, lists, searches, updates, and deletes students', async () => {
    const token = await registerAndGetToken();

    // Create student
    const createRes = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${token}`)
      .send({
        fullName: 'Elena Rostova',
        email: 'elena@university.edu',
        studentCode: 'STU-2026-8888',
        department: 'Biology',
        year: 3,
        gpa: 3.95,
        status: 'Active',
        phone: '555-9000',
      });

    expect(createRes.status).toBe(201);
    const createdId = createRes.body.student.id;
    expect(createRes.body.student.studentCode).toBe('STU-2026-8888');

    // Search by name / code / department
    const searchRes = await request(app)
      .get('/api/students?search=Rostova')
      .set('Authorization', `Bearer ${token}`);

    expect(searchRes.status).toBe(200);
    expect(searchRes.body.students).toHaveLength(1);
    expect(searchRes.body.students[0].email).toBe('elena@university.edu');
    expect(searchRes.body.stats.totalStudents).toBe(2);

    // Filter by department
    const filterRes = await request(app)
      .get('/api/students?department=Biology')
      .set('Authorization', `Bearer ${token}`);
    expect(filterRes.body.students).toHaveLength(1);

    // Update student
    const updateRes = await request(app)
      .put(`/api/students/${createdId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        gpa: 3.98,
        status: 'Graduated',
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.student.gpa).toBe(3.98);
    expect(updateRes.body.student.status).toBe('Graduated');

    // Delete student
    const deleteRes = await request(app)
      .delete(`/api/students/${createdId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(deleteRes.status).toBe(200);

    const afterDelete = await request(app)
      .get(`/api/students/${createdId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(afterDelete.status).toBe(404);
  });

  it('validates invalid GPA and rejects duplicate student email', async () => {
    const token = await registerAndGetToken();

    const invalidGpa = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${token}`)
      .send({
        fullName: 'Bad GPA',
        email: 'badgpa@university.edu',
        department: 'Mathematics',
        year: 2,
        gpa: 4.5,
      });

    expect(invalidGpa.status).toBe(400);

    const dupEmail = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${token}`)
      .send({
        fullName: 'Dup Email',
        email: 'registrar@university.edu',
        department: 'Mathematics',
        year: 2,
        gpa: 3.2,
      });

    expect(dupEmail.status).toBe(409);
  });
});
