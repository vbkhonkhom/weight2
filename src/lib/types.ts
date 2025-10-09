export type Role = "student" | "instructor";

export type TestType =
  | "bmi"
  | "sit_and_reach"
  | "hand_grip"
  | "chair_stand"
  | "step_up";

export type EvaluationCategory = string;

export interface User {
  id: string;
  role: Role;
  fullName: string;
  email: string;
  gender: "male" | "female";
  birthdate: string; // ISO string yyyy-mm-dd
  classId?: string;
  className?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClassSummary {
  id: string;
  className: string;
  classCode: string;
  studentCount: number;
  latestAverages: Partial<Record<TestType, number>>;
}

export interface TestResult {
  id: string;
  userId: string;
  testType: TestType;
  recordedAt: string;
  value: number;
  derivedValue?: number;
  evaluation: EvaluationCategory;
  notes?: string;
}

export interface StandardRow {
  id: string;
  testType: TestType;
  gender: "male" | "female";
  ageMin: number;
  ageMax: number;
  category: EvaluationCategory;
  minValue: number | null;
  maxValue: number | null;
  comparison: "range" | "threshold";
}

export interface SessionPayload {
  token: string;
  user: User;
}

export interface StudentDashboardPayload {
  results: TestResult[];
  standards: StandardRow[];
  historyByTest: Record<TestType, TestResult[]>;
}

export interface InstructorDashboardPayload {
  classes: ClassSummary[];
  roster?: Array<User & { latestResults: Partial<Record<TestType, TestResult>> }>;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
