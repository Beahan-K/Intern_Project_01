import crypto from 'node:crypto';
import { Student } from '../models/Student.js';

/**
 * Generates a unique student code like STU-2026-4812.
 */
export async function generateUniqueStudentCode() {
  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const suffix = crypto.randomInt(1000, 9999);
    const code = `STU-${year}-${suffix}`;
    const existing = await Student.exists({ studentCode: code });
    if (!existing) return code;
  }
  return `STU-${year}-${Date.now().toString().slice(-6)}`;
}

/**
 * Escapes special regular expression characters for safe MongoDB $regex search.
 */
export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
