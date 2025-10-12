import {
  type ApiResponse,
  type BodyMeasurementPhase,
  type BodyMeasurementResponse,
  type BodyMeasurementValueMap,
  type BodyMeasurements,
  type ClassStudentsResponse,
  type InstructorDashboardPayload,
  type ChangePasswordPayload,
  type ChangePasswordResponse,
  type ImportStudentPayload,
  type ImportStudentsRequest,
  type ImportStudentsResponse,
  type SessionPayload,
  type StudentDashboardPayload,
  type StandardPayload,
  type StandardRow,
  type TestResult,
  type TestType,
  type User,
} from "./types";

const BASE_URL = (process.env.NEXT_PUBLIC_GAS_BASE_URL ?? "").trim();
const API_KEY = process.env.NEXT_PUBLIC_GAS_API_KEY ?? "";
const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === "true";

interface FetchArgs {
  action: string;
  method?: "GET" | "POST";
  body?: Record<string, unknown>;
  token?: string;
  query?: Record<string, string | number | undefined>;
}

export class ApiError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = "ApiError";
  }
}

const withAction = (action: string) => {
  const params = new URLSearchParams();
  params.set("action", action);
  return params;
};

async function callApi<T>(args: FetchArgs): Promise<T> {
  const { action, method = "GET", body, token, query } = args;

  if (USE_MOCKS || !BASE_URL) {
    return mockCall<T>(args);
  }

  const params = withAction(action);
  if (API_KEY) params.set("key", API_KEY);

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null) params.set(key, String(value));
    });
  }

  if (token && method === "GET") {
    params.set("token", token);
  }

  const url = `/api/gas?${params.toString()}`;

  // ส่ง token + body เฉพาะ POST
  const requestBody =
    method === "POST"
      ? {
          ...body,
          ...(token ? { token } : {}),
        }
      : undefined;

  // หลีกเลี่ยง CORS preflight: GET ไม่ใส่ header เลย, POST ใช้ text/plain
  const headers: Record<string, string> = {};
  if (method === "POST") {
    headers["Content-Type"] = "text/plain;charset=utf-8";
  }

  const res = await fetch(url, {
    method,
    headers,
    body: requestBody ? JSON.stringify(requestBody) : undefined,
    cache: "no-store",
  });

  if (!res.ok) {
    const payload = await res.text();
    throw new ApiError(payload || "Request failed", res.status);
  }

  const rawPayload = (await res.json()) as ApiResponse<T> & Record<string, unknown>;

  if (!rawPayload.success) {
    throw new ApiError(rawPayload.error ?? "Unknown API error");
  }

  if (rawPayload.data !== undefined && rawPayload.data !== null) {
    return rawPayload.data;
  }

  const fallbackKeys = Object.keys(rawPayload).filter((key) =>
    key !== "success" && key !== "data" && key !== "error"
  );

  if (fallbackKeys.length > 0) {
    const fallback: Record<string, unknown> = {};
    fallbackKeys.forEach((key) => {
      fallback[key] = rawPayload[key];
    });
    return fallback as T;
  }

  return undefined as T;
}

export const api = {
  async ping() {
    return callApi<{ message: string }>({ action: "ping" });
  },

  async sendOTP(email: string) {
    return callApi<{ message: string }>({
      action: "sendOTP",
      method: "POST",
      body: { email },
    });
  },

  async verifyOTP(email: string, otp: string) {
    return callApi<{ message: string }>({
      action: "verifyOTP",
      method: "POST",
      body: { email, otp },
    });
  },

  async register(input: {
    role: User["role"];
    fullName: string;
    email: string;
    password: string;
    gender: User["gender"];
    birthdate: string;
    age?: number;
    classCode?: string;
    otpVerified?: boolean;
  }) {
    const genderThai = input.gender === "male" ? "ชาย" : "หญิง";
    return callApi<SessionPayload>({
      action: "register",
      method: "POST",
      body: {
        ...input,
        gender: genderThai,
      },
    });
  },

  async login(input: { email: string; password: string }) {
    return callApi<SessionPayload>({
      action: "login",
      method: "POST",
      body: input,
    });
  },

  async getStudentDashboard(token: string) {
    return callApi<StudentDashboardPayload>({
      action: "studentDashboard",
      token,
    });
  },

  async getInstructorDashboard(token: string, classId?: string) {
    return callApi<InstructorDashboardPayload>({
      action: "instructorDashboard",
      token,
      query: classId ? { classId } : undefined,
    });
  },

  async createClass(token: string, className: string) {
    return callApi<{ classId: string; classCode: string }>({
      action: "createClass",
      method: "POST",
      token,
      body: { className },
    });
  },

  async joinClass(token: string, classCode: string) {
    return callApi<{ classId: string }>({
      action: "joinClass",
      method: "POST",
      token,
      body: { classCode },
    });
  },

  async recordTest(
    token: string,
    payload: {
      testType: TestType;
      value: number;
      weightKg?: number;
      heightM?: number;
      notes?: string;
    },
  ) {
    return callApi<{ result: TestResult; results: TestResult[] }>({
      action: "recordTest",
      method: "POST",
      token,
      body: payload,
    });
  },

  async getBodyMeasurements(token: string) {
    return callApi<BodyMeasurementResponse>({
      action: "getBodyMeasurements",
      token,
    });
  },

  async recordBodyMeasurements(
    token: string,
    phase: BodyMeasurementPhase,
    measurements: BodyMeasurementValueMap,
  ) {
    return callApi<BodyMeasurementResponse>({
      action: "recordBodyMeasurements",
      method: "POST",
      token,
      body: { phase, measurements },
    });
  },

  async getClassStudents(token: string, classId: string) {
    return callApi<ClassStudentsResponse>({
      action: "getClassStudents",
      token,
      query: { classId },
    });
  },

  async createStandard(token: string, standardData: StandardPayload) {
    return callApi<{ id: string; success: boolean }>({
      action: "createStandard",
      method: "POST",
      token,
      body: standardData as unknown as Record<string, unknown>,
    });
  },

  async updateStandard(token: string, standardData: StandardPayload & { id: string }) {
    return callApi<{ success: boolean }>({
      action: "updateStandard",
      method: "POST",
      token,
      body: standardData as unknown as Record<string, unknown>,
    });
  },

  async deleteStandard(token: string, standardId: string) {
    return callApi<{ success: boolean }>({
      action: "deleteStandard",
      method: "POST",
      token,
      query: { standardId },
    });
  },

  async importStudents(token: string, data: ImportStudentsRequest) {
    return callApi<ImportStudentsResponse>({
      action: "importStudents",
      method: "POST",
      token,
      body: data as unknown as Record<string, unknown>,
    });
  },

  async changePassword(token: string, payload: ChangePasswordPayload) {
    return callApi<ChangePasswordResponse>({
      action: "changePassword",
      method: "POST",
      token,
      body: payload as unknown as Record<string, unknown>,
    });
  },

  async createStudentRosterSheet(
    token: string,
    data: { classId: string; className: string; classCode: string },
  ) {
    return callApi<{
      spreadsheetId: string;
      spreadsheetUrl: string;
      name: string;
    }>({
      action: "createRosterTemplate",
      method: "POST",
      token,
      body: data,
    });
  },

  async listStandards(token?: string) {
    return callApi<StandardRow[]>({
      action: "standards",
      token,
    });
  },

  // Helper method for easier API calls
  async post<T>(action: string, body: Record<string, unknown>, token?: string): Promise<T> {
    return callApi<T>({
      action,
      method: "POST",
      body,
      token,
    });
  },

  async get<T>(action: string, query?: Record<string, string | number>, token?: string): Promise<T> {
    return callApi<T>({
      action,
      method: "GET",
      query,
      token,
    });
  },
};

/**
 * Mock helpers allow local development without a live Apps Script backend.
 * The mocks are intentionally lightweight and only cover the UI happy paths.
 */
const mockState = {
  user: null as SessionPayload["user"] | null,
  token: "mock-token",
  results: [] as TestResult[],
  bodyMeasurements: { before: null, after: null } as BodyMeasurementResponse,
};

const mockCall = async <T,>(args: FetchArgs): Promise<T> => {
  const { action, body } = args;

  await new Promise((resolve) => setTimeout(resolve, 250));

  switch (action) {
    case "register":
    case "login": {
      const user: User = {
        id: "user_mock",
        role: (body?.role ?? "student") as User["role"],
        fullName:
          (body?.fullName as string) ??
          (mockState.user?.fullName ?? "Mocked User"),
        email: (body?.email as string) ?? "mock@example.com",
        gender: (body?.gender as User["gender"]) ?? "female",
        birthdate: "1995-01-01",
        classId: "class_mock",
        className: "Mocked Class",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      mockState.user = user;
      return {
        token: mockState.token,
        user,
      } as T;
    }
    case "studentDashboard": {
      return {
        results: mockState.results,
        standards: [],
        historyByTest: {},
      } as T;
    }
    case "recordTest": {
      const newResult: TestResult = {
        id: `tr_${mockState.results.length + 1}`,
        userId: mockState.user?.id ?? "user_mock",
        testType: body?.testType as TestType,
        recordedAt: new Date().toISOString(),
        value: Number(body?.value ?? 0),
        derivedValue: Number(body?.value ?? 0),
        evaluation: "Good",
        notes: (body?.notes as string) ?? "",
      };
      mockState.results = [newResult, ...mockState.results];
      return { result: newResult, results: mockState.results } as T;
    }
    case "getBodyMeasurements": {
      return mockState.bodyMeasurements as T;
    }
    case "recordBodyMeasurements": {
      const phase = (body?.phase as BodyMeasurementPhase) ?? "before";
      const measurements = (body?.measurements || {}) as BodyMeasurementValueMap;
      const entry: BodyMeasurements = {
        phase,
        recordedAt: new Date().toISOString(),
        ...measurements,
      };
      mockState.bodyMeasurements = {
        ...mockState.bodyMeasurements,
        [phase]: entry,
      };
      return mockState.bodyMeasurements as T;
    }
    case "instructorDashboard": {
      const classId = args.query?.classId as string | undefined;
      const payload = {
        classes: [
          {
            id: "class_mock",
            className: "ชั้นเรียนทดลอง",
            classCode: "ABC123",
            studentCount: 12,
            latestAverages: {
              bmi: 22.5,
              chair_stand: 44,
            },
          },
        ],
      } as InstructorDashboardPayload;

      if (classId === "class_mock") {
        payload.roster = [
          {
            id: "student_1",
            role: "student",
            fullName: "นักเรียนตัวอย่าง",
            email: "student@example.com",
            gender: "female",
            birthdate: "1997-06-01",
            classId: "class_mock",
            className: "ชั้นเรียนทดลอง",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            latestResults: {
              bmi: {
                id: "tr_student_1_bmi",
                userId: "student_1",
                testType: "bmi",
                recordedAt: new Date().toISOString(),
                value: 21.5,
                derivedValue: 21.5,
                evaluation: "Good",
              },
            },
          },
        ];
      }

      return payload as T;
    }
    case "getClassStudents": {
      return {
        students: [
          {
            id: "student_mock",
            fullName: "นักเรียนทดลอง",
            email: "student@example.com",
            age: 20,
            gender: "female",
            latestBMI: 21.4,
            testResults: {
              bmi: 21.4,
              bodyFat: 18.2,
              muscleMass: 36.5,
              overallScore: 84,
              lastTestDate: new Date().toISOString().slice(0, 10),
            },
            performanceLevel: "good",
          },
        ],
      } as T;
    }
    case "createClass": {
      return {
        classId: "class_mock",
        classCode: "CODE12",
      } as T;
    }
    case "standards": {
      return [] as T;
    }
    case "createStandard": {
      return { id: "standard_mock", success: true } as T;
    }
    case "updateStandard": {
      return { success: true } as T;
    }
    case "deleteStandard": {
      return { success: true } as T;
    }
    case "importStudents": {
      const students = (body?.students as ImportStudentPayload[]) ?? [];
      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789";
      const generatePassword = () => {
        let output = "";
        for (let i = 0; i < 6; i += 1) {
          output += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
        }
        return output;
      };

      const credentials = students.map((student) => {
        const studentId = String(student?.studentId ?? "").trim() || `student${Math.random().toString(36).slice(2, 8)}`;
        const email =
          (student?.email && student.email.trim() !== "")
            ? student.email.trim()
            : `${studentId}@student.wth.ac.th`;
        return {
          studentId,
          email,
          password: generatePassword(),
        };
      });

      return {
        success: true,
        imported: students.length,
        total: students.length,
        credentials,
      } as T;
    }
    case "changePassword": {
      return {
        success: true,
        message: "อัปเดตรหัสผ่าน (mock) แล้ว",
      } as T;
    }
    case "createRosterTemplate": {
      return {
        spreadsheetId: "mock-spreadsheet-id",
        spreadsheetUrl: "https://docs.google.com/spreadsheets/d/mock-spreadsheet-id",
        name: "แบบฟอร์มรวบรวมนักศึกษา (Mock)",
      } as T;
    }
    default:
      throw new ApiError(`Mock for action "${action}" not implemented`);
  }
};
