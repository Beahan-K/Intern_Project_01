import mongoose from 'mongoose';

export const DEPARTMENTS = [
  'Computer Science',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Business Administration',
  'Mathematics',
  'Biology',
  'Psychology',
  'Data Science',
];

export const STUDENT_STATUSES = ['Active', 'Probation', 'Graduated', 'Inactive'];

const studentSchema = new mongoose.Schema(
  {
    studentCode: {
      type: String,
      required: [true, 'Student ID code is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: [24, 'Student ID code cannot exceed 24 characters'],
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [30, 'Phone number cannot exceed 30 characters'],
      default: '',
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      enum: {
        values: DEPARTMENTS,
        message: 'Invalid department selected',
      },
      default: 'Computer Science',
    },
    year: {
      type: Number,
      required: [true, 'Academic year is required'],
      min: [1, 'Academic year must be between 1 and 6'],
      max: [6, 'Academic year must be between 1 and 6'],
      default: 1,
    },
    gpa: {
      type: Number,
      min: [0, 'GPA must be between 0.0 and 4.0'],
      max: [4, 'GPA must be between 0.0 and 4.0'],
      default: 3.5,
    },
    status: {
      type: String,
      enum: {
        values: STUDENT_STATUSES,
        message: 'Invalid student status',
      },
      default: 'Active',
    },
    enrollmentDate: {
      type: Date,
      default: Date.now,
    },
    address: {
      type: String,
      trim: true,
      maxlength: [300, 'Address cannot exceed 300 characters'],
      default: '',
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

studentSchema.index({ fullName: 'text', email: 'text', studentCode: 'text', department: 'text' });

studentSchema.methods.toClientJSON = function toClientJSON() {
  return {
    id: this._id.toString(),
    studentCode: this.studentCode,
    fullName: this.fullName,
    email: this.email,
    phone: this.phone,
    department: this.department,
    year: this.year,
    gpa: this.gpa,
    status: this.status,
    enrollmentDate: this.enrollmentDate ? this.enrollmentDate.toISOString().split('T')[0] : '',
    address: this.address,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const Student = mongoose.model('Student', studentSchema);
