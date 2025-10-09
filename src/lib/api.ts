import {
  type ApiResponse,
  type InstructorDashboardPayload,
  type SessionPayload,
  type StudentDashboardPayload,
  type TestResult,
  type TestType,
  type User,
} from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_GAS_BASE_URL ?? "";
const API_KEY = process.env.NEXT_PUBLIC_GAS_API_KEY ?? "";
const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === "true";

// Mock API fallback function
async function callMockApi<T>(args: FetchArgs): Promise<T> {
  const { action, body } = args;
  
  console.log("🔧 Using mock API for:", action);
  
  // จำลองการทำงานของ API
  await new Promise(resolve => setTimeout(resolve, 1000)); // จำลอง network delay
  
  switch (action) {
    case 'register':
      return {
        success: true,
        message: "สร้างบัญชีสำเร็จ (Mock Mode)",
        data: {
          id: Date.now().toString(),
          username: body?.username,
          fullName: body?.fullName,
          role: 'student',
          token: 'mock-token-' + Date.now()
        }
      } as T;
      
    case 'login':
      return {
        success: true,
        message: "เข้าสู่ระบบสำเร็จ (Mock Mode)",
        data: {
          id: "1",
          username: body?.username,
          fullName: "ผู้ใช้ทดสอบ",
          role: 'student',
          token: 'mock-token-' + Date.now()
        }
      } as T;
      
    default:
      throw new ApiError(`Mock API does not support action: ${action}`);
  }
}

interface FetchArgs {
  action: string;
  method?: "GET" | "POST";
  body?: Record<string, unknown>;
  token?: string;
  query?: Record<string, string | number | undefined>;
}

class ApiError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = "ApiError";
  }
}

const toSearchParams = (query?: FetchArgs["query"]) => {
  if (!query) return "";
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      params.set(key, String(value));
    }
  });
  return params.toString();
};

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
  if (API_KEY) {
    params.set("key", API_KEY);
  }
  
  // เพิ่ม query parameters
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.set(key, String(value));
      }
    });
  }

  const url = `${BASE_URL}?${params.toString()}`;
  
  // สำหรับ POST request ให้ส่ง token และ body ใน payload
  const requestBody = method === "POST" ? {
    ...body,
    ...(token ? { token } : {}),
  } : undefined;

  let res: Response;
  
  try {
    res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: requestBody ? JSON.stringify(requestBody) : undefined,
      cache: "no-store",
      mode: "cors", // เพิ่ม CORS mode
    });
  } catch (error) {
    console.error("Network error:", error);
    
    // หากเป็น register หรือ login และเกิด error ให้ลองใช้ mock data ชั่วคราว
    if ((action === 'register' || action === 'login') && method === 'POST') {
      console.warn("API connection failed, falling back to mock mode");
      // สลับไปใช้ mock data ชั่วคราว
      return await callMockApi(args);
    }
    
    throw new Error(`ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  if (!res.ok) {
    const payload = await res.text();
    throw new ApiError(payload || "Request failed", res.status);
  }

  const payload = (await res.json()) as ApiResponse<T>;
  if (!payload.success || !payload.data) {
    throw new ApiError(payload.error ?? "Unknown API error");
  }

  return payload.data;
}

export const api = {
  async ping() {
    return callApi<{ message: string }>({ action: "ping" });
  },

  async register(input: {
    role: User["role"];
    fullName: string;
    email: string;
    password: string;
    gender: User["gender"];
    birthdate: string;
    classCode?: string;
  }) {
    // แปลงเพศเป็นภาษาไทยตาม Apps Script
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

  async listStandards(token: string) {
    return callApi<{ standards: StudentDashboardPayload["standards"] }>({
      action: "standards",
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
};

// Helper function to convert Thai gender to English
function convertThaiGenderToEnglish(thaiGender: string): "male" | "female" {
  return thaiGender === "ชาย" ? "male" : "female";
}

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
    case "createClass": {
      return {
        classId: "class_mock",
        classCode: "CODE12",
      } as T;
    }
    case "standards": {
      return { standards: [] } as T;
    }
    default:
      throw new ApiError(`Mock for action "${action}" not implemented`);
  }
};
