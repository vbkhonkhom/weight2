/**
 * WTH Fitness App – Google Apps Script backend
 *
 * This script exposes REST-style actions for the Next.js frontend to read/write
 * data in Google Sheets. Deploy as a Web App (execute as you, accessible to
 * anyone with the link) and share the Spreadsheet with the script account.
 */

const CONFIG = {
  SHEET_ID: SpreadsheetApp.getActiveSpreadsheet().getId(),
  TOKEN_TTL_HOURS: 12,
};

const SHEET_NAMES = {
  USERS: "Users",
  CLASSES: "Classes",
  TEST_RESULTS: "TestResults",
  STANDARDS: "Standards",
};

const HEADERS = {
  Users: [
    "id",
    "role",
    "full_name",
    "email",
    "password_hash",
    "gender",
    "birthdate",
    "class_id",
    "created_at",
    "updated_at",
  ],
  Classes: ["id", "instructor_id", "class_name", "class_code", "created_at"],
  TestResults: [
    "id",
    "user_id",
    "test_type",
    "recorded_at",
    "value",
    "derived_value",
    "evaluation",
    "notes",
  ],
  Standards: [
    "id",
    "test_type",
    "gender",
    "age_min",
    "age_max",
    "category",
    "min_value",
    "max_value",
    "comparison",
  ],
};

function doGet(e) {
  return handleRequest("GET", e);
}

function doPost(e) {
  return handleRequest("POST", e);
}

function doOptions(e) {
  // จัดการ CORS preflight requests
  const output = ContentService.createTextOutput('OK')
    .setMimeType(ContentService.MimeType.TEXT);
  addCorsHeaders(output);
  return output;
}

// ===============================================================
// --- ✅ [ฟังก์ชันใหม่] สำหรับสร้างหัวตารางทั้งหมด ---
// ===============================================================
/**
 * สร้างหัวข้อคอลัมน์สำหรับทุกชีตที่จำเป็น
 * ให้รันฟังก์ชันนี้ด้วยตนเองเป็นอันดับแรกเพื่อตั้งค่าโครงสร้างของ Spreadsheet
 */
function initializeSheetHeaders() {
  const sheetKeys = Object.keys(SHEET_NAMES); //จะได้ ["USERS", "CLASSES", ...]

  sheetKeys.forEach(key => {
    const sheetName = SHEET_NAMES[key];
    const headers = HEADERS[key];
    try {
      const sheet = getSheet(sheetName);
      if (headers && headers.length > 0) {
        sheet.clear(); // ล้างข้อมูลเก่าทิ้งทั้งหมด
        sheet.appendRow(headers); // เพิ่มแถวหัวข้อ
        Logger.log(`Headers created for sheet: ${sheetName}`);
      }
    } catch (error) {
      Logger.log(`Error setting up sheet "${sheetName}": ${error.message}. Please ensure the sheet exists.`);
    }
  });
}

function handleRequest(method, e) {
  try {
    const action = (e?.parameter?.action || "").trim();
    if (!action) {
      return respondError("Missing action parameter", 400);
    }

    const apiKey = (e?.parameter?.key || "").trim();
    if (!verifyApiKey(apiKey)) {
      return respondError("Unauthorized", 401);
    }

    const payload =
      method === "POST"
        ? parseJsonSafe(e?.postData?.contents) || {}
        : {};

    const token =
      method === "POST"
        ? payload?.token || e?.parameter?.token
        : e?.parameter?.token;

    switch (action) {
      case "ping":
        return respond({ message: "pong" });
      case "register":
        return respond(registerUser(payload));
      case "login":
        return respond(loginUser(payload));
      case "createClass":
        return respond(requireAuth(token, "instructor", (user) =>
          createClass(user, payload),
        ));
      case "joinClass":
        return respond(requireAuth(token, "student", (user) =>
          joinClass(user, payload),
        ));
      case "recordTest":
        return respond(requireAuth(token, null, (user) =>
          recordTest(user, payload),
        ));
      case "studentDashboard":
        return respond(requireAuth(token, "student", (user) =>
          getStudentDashboard(user),
        ));
      case "instructorDashboard":
        return respond(requireAuth(token, "instructor", (user) =>
          getInstructorDashboard(user, e?.parameter?.classId),
        ));
      case "standards":
        return respond(requireAuth(token, null, () => listStandards()));
      default:
        return respondError(`Unsupported action: ${action}`, 404);
    }
  } catch (error) {
    Logger.log(error);
    return respondError(error.message || "Unexpected error");
  }
}

function respond(data) {
  return ContentService.createTextOutput(
    JSON.stringify({ success: true, data }),
  ).setMimeType(ContentService.MimeType.JSON);
}

function respondError(message, status) {
  return ContentService.createTextOutput(
    JSON.stringify({ success: false, error: message }),
  )
    .setMimeType(ContentService.MimeType.JSON)
    .setStatusCode(status || 500);
}

function parseJsonSafe(body) {
  try {
    return body ? JSON.parse(body) : null;
  } catch (error) {
    return null;
  }
}

function getSpreadsheet() {
  const sheetId = CONFIG.SHEET_ID || getProperty("SHEET_ID");
  if (!sheetId) {
    throw new Error("Missing Spreadsheet ID in CONFIG or Script Properties");
  }
  return SpreadsheetApp.openById(sheetId);
}

function getSheet(name) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(name);
  if (!sheet) {
    throw new Error(`Sheet "${name}" not found`);
  }
  return sheet;
}

function verifyApiKey(apiKey) {
  const stored = getProperty("API_KEY");
  if (!stored) {
    throw new Error("API_KEY script property is not set");
  }
  return apiKey && apiKey === stored;
}

function getProperty(key) {
  return PropertiesService.getScriptProperties().getProperty(key);
}

function setProperty(key, value) {
  PropertiesService.getScriptProperties().setProperty(key, value);
}

function generateId() {
  return Utilities.getUuid().replace(/-/g, "");
}

function hashPassword(password) {
  const pepper = getProperty("PASSWORD_PEPPER");
  if (!pepper) {
    throw new Error("PASSWORD_PEPPER script property is not set");
  }
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    password + pepper,
  );
  return digest.map((b) => (`0${(b & 0xff).toString(16)}`).slice(-2)).join("");
}

function verifyPassword(password, storedHash) {
  return hashPassword(password) === storedHash;
}

function getTokenSecret() {
  let secret = getProperty("TOKEN_SECRET");
  if (!secret) {
    secret = Utilities.base64EncodeWebSafe(
      Utilities.getUuid() + Utilities.getUuid(),
    );
    setProperty("TOKEN_SECRET", secret);
  }
  return secret;
}

function issueToken(user) {
  const payload = {
    userId: user.id,
    role: user.role,
    exp: Date.now() + CONFIG.TOKEN_TTL_HOURS * 60 * 60 * 1000,
  };
  const payloadString = JSON.stringify(payload);
  const signature = Utilities.computeHmacSha256Signature(
    payloadString,
    getTokenSecret(),
  );
  const token =
    Utilities.base64EncodeWebSafe(payloadString) +
    "." +
    Utilities.base64EncodeWebSafe(signature);
  return token;
}

function decodeToken(token) {
  if (!token || token.indexOf(".") === -1) {
    throw new Error("Invalid token");
  }
  const [payloadPart, signaturePart] = token.split(".");
  const payloadString = Utilities.newBlob(
    Utilities.base64DecodeWebSafe(payloadPart),
  ).getDataAsString();
  const expectedSignature = Utilities.base64EncodeWebSafe(
    Utilities.computeHmacSha256Signature(payloadString, getTokenSecret()),
  );

  if (expectedSignature !== signaturePart) {
    throw new Error("Invalid token signature");
  }

  const payload = JSON.parse(payloadString);
  if (Date.now() > payload.exp) {
    throw new Error("Token expired");
  }
  return payload;
}

function requireAuth(token, role, handler) {
  if (!token) {
    throw new Error("Missing token");
  }
  const payload = decodeToken(token);
  const user = findUserById(payload.userId);
  if (!user) {
    throw new Error("User not found");
  }
  if (role && user.role !== role) {
    throw new Error("Insufficient permissions");
  }
  return handler(user);
}

function registerUser(input) {
  const { role, fullName, email, password, gender, birthdate, classCode } =
    input;

  if (!role || !fullName || !email || !password || !gender || !birthdate) {
    throw new Error("กรอกข้อมูลไม่ครบ");
  }

  const users = listUsers();
  if (users.find((u) => u.email.toLowerCase() === email.toLowerCase())) {
    throw new Error("อีเมลถูกใช้แล้ว");
  }

  let classId = "";
  if (role === "student") {
    if (!classCode) {
      throw new Error("นักเรียนต้องกรอกรหัสชั้นเรียน");
    }
    const klass = findClassByCode(classCode);
    if (!klass) {
      throw new Error("ไม่พบรหัสชั้นเรียน");
    }
    classId = klass.id;
  }

  const now = new Date().toISOString();
  const user = {
    id: generateId(),
    role,
    full_name: fullName,
    email: email.toLowerCase(),
    password_hash: hashPassword(password),
    gender,
    birthdate,
    class_id: classId,
    created_at: now,
    updated_at: now,
  };

  appendRow(SHEET_NAMES.USERS, HEADERS.Users, user);

  const safeUser = sanitizeUser(user);
  return { token: issueToken(safeUser), user: safeUser };
}

function loginUser(input) {
  const { email, password } = input;
  if (!email || !password) {
    throw new Error("Missing credentials");
  }

  const users = listUsers();
  const user = users.find(
    (u) => u.email.toLowerCase() === String(email).toLowerCase(),
  );

  if (!user || !verifyPassword(password, user.password_hash)) {
    throw new Error("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
  }

  const safeUser = sanitizeUser(user);
  return { token: issueToken(safeUser), user: safeUser };
}

function createClass(user, input) {
  const { className } = input;
  if (!className) {
    throw new Error("กรุณากรอกชื่อชั้นเรียน");
  }

  const now = new Date().toISOString();
  const klass = {
    id: generateId(),
    instructor_id: user.id,
    class_name: className,
    class_code: generateClassCode(),
    created_at: now,
  };

  appendRow(SHEET_NAMES.CLASSES, HEADERS.Classes, klass);
  return { classId: klass.id, classCode: klass.class_code };
}

function joinClass(user, input) {
  const { classCode } = input;
  if (!classCode) {
    throw new Error("กรุณากรอกรหัสชั้นเรียน");
  }
  const klass = findClassByCode(classCode);
  if (!klass) {
    throw new Error("ไม่พบรหัสชั้นเรียน");
  }
  updateUserClass(user.id, klass.id);
  return { classId: klass.id };
}

function recordTest(user, input) {
  const { testType, value, weightKg, heightM, notes } = input;
  if (!testType || value === undefined) {
    throw new Error("ข้อมูลไม่ครบถ้วน");
  }

  const standards = listStandards();
  const age = calculateAge(user.birthdate);

  let derivedValue = Number(value);
  let evaluationValue = Number(value);
  let finalNotes = notes || "";

  if (testType === "bmi") {
    if (!weightKg || !heightM) {
      throw new Error("BMI ต้องกรอกน้ำหนักและส่วนสูง");
    }
    const bmi = roundNumber(Number(weightKg) / (Number(heightM) ** 2), 2);
    derivedValue = bmi;
    evaluationValue = bmi;
    finalNotes = composeNotes(
      finalNotes,
      `น้ำหนัก ${weightKg} กก. ส่วนสูง ${Number(heightM).toFixed(2)} ม.`,
    );
  } else if (testType === "hand_grip") {
    if (!weightKg) {
      throw new Error("แรงบีบมือ ต้องกรอกน้ำหนักตัว");
    }
    const ratio = roundNumber(Number(value) / Number(weightKg), 2);
    derivedValue = ratio;
    evaluationValue = ratio;
    finalNotes = composeNotes(
      finalNotes,
      `แรงบีบ ${value} กก. น้ำหนัก ${weightKg} กก.`,
    );
  }

  const matched = findStandardMatch(
    standards,
    testType,
    user.gender,
    age,
    evaluationValue,
  );

  const result = {
    id: generateId(),
    user_id: user.id,
    test_type: testType,
    recorded_at: new Date().toISOString(),
    value: roundNumber(Number(value), 2),
    derived_value: roundNumber(Number(derivedValue), 2),
    evaluation: matched ? matched.category : "ไม่มีเกณฑ์อ้างอิง",
    notes: finalNotes,
  };

  appendRow(SHEET_NAMES.TEST_RESULTS, HEADERS.TestResults, result);

  const allResults = listTestResultsForUser(user.id);
  return { result: result, results: allResults };
}

function getStudentDashboard(user) {
  const results = listTestResultsForUser(user.id);
  const grouped = results.reduce((acc, current) => {
    const key = current.test_type;
    if (!acc[key]) acc[key] = [];
    acc[key].push(current);
    return acc;
  }, {});

  Object.keys(grouped).forEach((key) => {
    grouped[key].sort(
      (a, b) =>
        new Date(b.recorded_at).getTime() -
        new Date(a.recorded_at).getTime(),
    );
  });

  return {
    results,
    historyByTest: grouped,
    standards: listStandards(),
  };
}

function getInstructorDashboard(user, classId) {
  const classes = listClasses().filter(
    (klass) => klass.instructor_id === user.id,
  );
  const students = listUsers().filter((u) => u.role === "student");
  const results = listAllTestResults();

  const classSummaries = classes.map((klass) => {
    const classStudents = students.filter((s) => s.class_id === klass.id);
    const latestAverages = {};
    ["bmi", "sit_and_reach", "hand_grip", "chair_stand", "step_up"].forEach(
      (test) => {
        const values = classStudents
          .map((student) => latestResultForStudent(results, student.id, test))
          .filter((r) => r)
          .map((r) => r.derived_value || r.value);
        if (values.length) {
          latestAverages[test] =
            Math.round(
              (values.reduce((sum, val) => sum + Number(val), 0) /
                values.length) *
                100,
            ) / 100;
        }
      },
    );
    return {
      id: klass.id,
      className: klass.class_name,
      classCode: klass.class_code,
      studentCount: classStudents.length,
      latestAverages,
    };
  });

  let roster = null;
  if (classId) {
    const rosterStudents = students.filter((s) => s.class_id === classId);
    roster = rosterStudents.map((student) => {
      const perTest = {};
      ["bmi", "sit_and_reach", "hand_grip", "chair_stand", "step_up"].forEach(
        (test) => {
          const latest = latestResultForStudent(results, student.id, test);
          if (latest) {
            perTest[test] = latest;
          }
        },
      );
      return {
        ...sanitizeUser(student),
        className:
          classes.find((klass) => klass.id === classId)?.class_name || "",
        latestResults: perTest,
      };
    });
  }

  return { classes: classSummaries, roster };
}

function listStandards() {
  const sheet = getSheet(SHEET_NAMES.STANDARDS);
  const rows = readRows(sheet, HEADERS.Standards);
  return rows.map((row) => ({
    id: row.id,
    testType: row.test_type,
    gender: row.gender,
    ageMin: Number(row.age_min),
    ageMax: Number(row.age_max),
    category: row.category,
    minValue: row.min_value === "" ? null : Number(row.min_value),
    maxValue: row.max_value === "" ? null : Number(row.max_value),
    comparison: row.comparison || "range",
  }));
}

function latestResultForStudent(results, userId, testType) {
  return results
    .filter((result) => result.user_id === userId && result.test_type === testType)
    .sort(
      (a, b) =>
        new Date(b.recorded_at).getTime() -
        new Date(a.recorded_at).getTime(),
    )[0];
}

function sanitizeUser(user) {
  return {
    id: user.id,
    role: user.role,
    fullName: user.full_name,
    email: user.email,
    gender: user.gender,
    birthdate: user.birthdate,
    classId: user.class_id,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
}

function updateUserClass(userId, classId) {
  const sheet = getSheet(SHEET_NAMES.USERS);
  const headers = HEADERS.Users;
  const values = sheet
    .getRange(2, 1, sheet.getLastRow() - 1, headers.length)
    .getValues();
  for (let i = 0; i < values.length; i++) {
    if (values[i][0] === userId) {
      values[i][7] = classId;
      values[i][9] = new Date().toISOString();
      sheet
        .getRange(i + 2, 1, 1, headers.length)
        .setValues([values[i]]);
      return;
    }
  }
  throw new Error("ไม่พบผู้ใช้ที่ต้องการอัปเดต");
}

function listUsers() {
  const sheet = getSheet(SHEET_NAMES.USERS);
  return readRows(sheet, HEADERS.Users);
}

function listClasses() {
  const sheet = getSheet(SHEET_NAMES.CLASSES);
  return readRows(sheet, HEADERS.Classes);
}

function listAllTestResults() {
  const sheet = getSheet(SHEET_NAMES.TEST_RESULTS);
  return readRows(sheet, HEADERS.TestResults);
}

function listTestResultsForUser(userId) {
  return listAllTestResults()
    .filter((row) => row.user_id === userId)
    .sort(
      (a, b) =>
        new Date(b.recorded_at).getTime() -
        new Date(a.recorded_at).getTime(),
    );
}

function findUserById(userId) {
  return listUsers().find((row) => row.id === userId);
}

function findClassByCode(classCode) {
  const normalized = String(classCode).trim().toUpperCase();
  return listClasses().find((klass) => klass.class_code === normalized);
}

function appendRow(sheetName, headers, rowObject) {
  const sheet = getSheet(sheetName);
  const row = headers.map((header) => rowObject[header] ?? "");
  sheet.appendRow(row);
}

function readRows(sheet, headers) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const range = sheet.getRange(2, 1, lastRow - 1, headers.length);
  const values = range.getValues();
  return values.map((row) => {
    const record = {};
    headers.forEach((header, index) => {
      record[header] = row[index];
    });
    return record;
  });
}

function roundNumber(value, precision) {
  const factor = Math.pow(10, precision || 2);
  return Math.round(Number(value) * factor) / factor;
}

function composeNotes(current, addition) {
  if (!addition) return current;
  if (!current) return addition;
  return `${current} | ${addition}`;
}

function generateClassCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    const idx = Math.floor(Math.random() * chars.length);
    code += chars[idx];
  }
  return code;
}

function calculateAge(isoDate) {
  const birth = new Date(isoDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

function findStandardMatch(standards, testType, gender, age, value) {
  const candidates = standards.filter(
    (row) =>
      row.testType === testType &&
      row.gender === gender &&
      age >= row.ageMin &&
      age <= row.ageMax,
  );
  for (let i = 0; i < candidates.length; i++) {
    const row = candidates[i];
    if (row.comparison === "threshold") {
      if (row.minValue !== null && row.maxValue === null && value >= row.minValue) {
        return row;
      }
      if (row.maxValue !== null && row.minValue === null && value <= row.maxValue) {
        return row;
      }
    } else {
      const min = row.minValue !== null ? row.minValue : -Infinity;
      const max = row.maxValue !== null ? row.maxValue : Infinity;
      if (value >= min && value <= max) {
        return row;
      }
    }
  }
  return null;
}

/**
 * Populate the Standards sheet using the dataset below.
 * Run this function manually after creating the Spreadsheet.
 */
function initializeStandards() {
  const sheet = getSheet(SHEET_NAMES.STANDARDS);
  sheet.clear();
  sheet.appendRow(HEADERS.Standards);

  const rows = [];
  STANDARD_DATA.forEach((entry) => {
    entry.bands.forEach((band) => {
      rows.push([
        generateId(),
        entry.testType,
        entry.gender,
        entry.ageMin,
        entry.ageMax,
        band.category,
        band.min === null || band.min === undefined ? "" : band.min,
        band.max === null || band.max === undefined ? "" : band.max,
        band.min !== null && band.min !== undefined && band.max !== null && band.max !== undefined
          ? "range"
          : "threshold",
      ]);
    });
  });

  if (rows.length) {
    sheet.getRange(2, 1, rows.length, HEADERS.Standards.length).setValues(rows);
  }
}

/**
 * Standards dataset transcribed from the Department of Physical Education PDF.
 * Values are inclusive. Null min/max denotes unbounded (<= or >=).
 */
const STANDARD_DATA = [
  // BMI – หญิง
  createBands("bmi", "หญิง", 19, 24, [
    { category: "อ้วน", min: 28.64, max: null },
    { category: "ท้วม", min: 23.9, max: 28.63 },
    { category: "สมส่วน", min: 19.16, max: 23.89 },
    { category: "ผอม", min: 13.6, max: 19.15 },
    { category: "ผอมมาก", min: null, max: 13.59 },
  ]),
  createBands("bmi", "หญิง", 25, 29, [
    { category: "อ้วน", min: 31.92, max: null },
    { category: "ท้วม", min: 26.54, max: 31.91 },
    { category: "สมส่วน", min: 21.2, max: 26.53 },
    { category: "ผอม", min: 13.68, max: 21.19 },
    { category: "ผอมมาก", min: null, max: 13.67 },
  ]),
  createBands("bmi", "หญิง", 30, 34, [
    { category: "อ้วน", min: 32.19, max: null },
    { category: "ท้วม", min: 26.64, max: 32.18 },
    { category: "สมส่วน", min: 21.09, max: 26.63 },
    { category: "ผอม", min: 13.72, max: 21.08 },
    { category: "ผอมมาก", min: null, max: 13.71 },
  ]),
  createBands("bmi", "หญิง", 35, 39, [
    { category: "อ้วน", min: 32.85, max: null },
    { category: "ท้วม", min: 26.85, max: 32.84 },
    { category: "สมส่วน", min: 20.82, max: 26.84 },
    { category: "ผอม", min: 14.23, max: 20.81 },
    { category: "ผอมมาก", min: null, max: 14.22 },
  ]),
  createBands("bmi", "หญิง", 40, 44, [
    { category: "อ้วน", min: 31.94, max: null },
    { category: "ท้วม", min: 26.6, max: 31.93 },
    { category: "สมส่วน", min: 21.31, max: 26.59 },
    { category: "ผอม", min: 14.37, max: 21.3 },
    { category: "ผอมมาก", min: null, max: 14.36 },
  ]),
  createBands("bmi", "หญิง", 45, 49, [
    { category: "อ้วน", min: 31.65, max: null },
    { category: "ท้วม", min: 26.2, max: 31.64 },
    { category: "สมส่วน", min: 20.41, max: 26.19 },
    { category: "ผอม", min: 14.52, max: 20.4 },
    { category: "ผอมมาก", min: null, max: 14.51 },
  ]),
  createBands("bmi", "หญิง", 50, 54, [
    { category: "อ้วน", min: 31.49, max: null },
    { category: "ท้วม", min: 26.96, max: 31.48 },
    { category: "สมส่วน", min: 22.52, max: 26.95 },
    { category: "ผอม", min: 14.89, max: 22.51 },
    { category: "ผอมมาก", min: null, max: 14.88 },
  ]),
  createBands("bmi", "หญิง", 55, 59, [
    { category: "อ้วน", min: 31.23, max: null },
    { category: "ท้วม", min: 26.81, max: 31.22 },
    { category: "สมส่วน", min: 21.84, max: 26.8 },
    { category: "ผอม", min: 14.99, max: 21.83 },
    { category: "ผอมมาก", min: null, max: 14.98 },
  ]),
  // BMI – ชาย
  createBands("bmi", "ชาย", 19, 24, [
    { category: "อ้วน", min: 29.42, max: null },
    { category: "ท้วม", min: 24.85, max: 29.41 },
    { category: "สมส่วน", min: 20.26, max: 24.84 },
    { category: "ผอม", min: 13.95, max: 20.25 },
    { category: "ผอมมาก", min: null, max: 13.94 },
  ]),
  createBands("bmi", "male", 25, 29, [
    { category: "อ้วน", min: 30.31, max: null },
    { category: "ท้วม", min: 25.66, max: 30.3 },
    { category: "สมส่วน", min: 21, max: 25.65 },
    { category: "ผอม", min: 13.92, max: 20.99 },
    { category: "ผอมมาก", min: null, max: 13.91 },
  ]),
  createBands("bmi", "male", 30, 34, [
    { category: "อ้วน", min: 31.19, max: null },
    { category: "ท้วม", min: 26.24, max: 31.18 },
    { category: "สมส่วน", min: 21.13, max: 26.23 },
    { category: "ผอม", min: 14.14, max: 21.12 },
    { category: "ผอมมาก", min: null, max: 14.13 },
  ]),
  createBands("bmi", "male", 35, 39, [
    { category: "อ้วน", min: 31.22, max: null },
    { category: "ท้วม", min: 26.27, max: 31.21 },
    { category: "สมส่วน", min: 21.31, max: 26.26 },
    { category: "ผอม", min: 14.21, max: 21.3 },
    { category: "ผอมมาก", min: null, max: 14.2 },
  ]),
  createBands("bmi", "male", 40, 44, [
    { category: "อ้วน", min: 31.23, max: null },
    { category: "ท้วม", min: 26.31, max: 31.22 },
    { category: "สมส่วน", min: 21.38, max: 26.3 },
    { category: "ผอม", min: 14.28, max: 21.37 },
    { category: "ผอมมาก", min: null, max: 14.27 },
  ]),
  createBands("bmi", "male", 45, 49, [
    { category: "อ้วน", min: 31.37, max: null },
    { category: "ท้วม", min: 26.41, max: 31.36 },
    { category: "สมส่วน", min: 21.43, max: 26.4 },
    { category: "ผอม", min: 14.64, max: 21.42 },
    { category: "ผอมมาก", min: null, max: 14.63 },
  ]),
  createBands("bmi", "male", 50, 54, [
    { category: "อ้วน", min: 31.75, max: null },
    { category: "ท้วม", min: 26.63, max: 31.74 },
    { category: "สมส่วน", min: 21.42, max: 26.62 },
    { category: "ผอม", min: 14.66, max: 21.41 },
    { category: "ผอมมาก", min: null, max: 14.65 },
  ]),
  createBands("bmi", "male", 55, 59, [
    { category: "อ้วน", min: 31.83, max: null },
    { category: "ท้วม", min: 26.58, max: 31.82 },
    { category: "สมส่วน", min: 21.34, max: 26.57 },
    { category: "ผอม", min: 14.75, max: 21.33 },
    { category: "ผอมมาก", min: null, max: 14.74 },
  ]),
  // Sit and Reach – Female
  createBands("sit_and_reach", "˭ԧ", 19, 24, [
    { category: "ดีมาก", min: 27, max: null },
    { category: "ดี", min: 20, max: 26 },
    { category: "ปานกลาง", min: 13, max: 19 },
    { category: "ต่ำ", min: 5, max: 12 },
    { category: "ต่ำมาก", min: null, max: 4 },
  ]),
  createBands("sit_and_reach", "˭ԧ", 25, 29, [
    { category: "ดีมาก", min: 26, max: null },
    { category: "ดี", min: 19, max: 25 },
    { category: "ปานกลาง", min: 12, max: 18 },
    { category: "ต่ำ", min: 4, max: 11 },
    { category: "ต่ำมาก", min: null, max: 3 },
  ]),
  createBands("sit_and_reach", "˭ԧ", 30, 34, [
    { category: "ดีมาก", min: 23, max: null },
    { category: "ดี", min: 17, max: 22 },
    { category: "ปานกลาง", min: 10, max: 16 },
    { category: "ต่ำ", min: 3, max: 9 },
    { category: "ต่ำมาก", min: null, max: 2 },
  ]),
  createBands("sit_and_reach", "˭ԧ", 35, 39, [
    { category: "ดีมาก", min: 22, max: null },
    { category: "ดี", min: 15, max: 21 },
    { category: "ปานกลาง", min: 8, max: 14 },
    { category: "ต่ำ", min: 1, max: 7 },
    { category: "ต่ำมาก", min: null, max: 0 },
  ]),
  createBands("sit_and_reach", "˭ԧ", 40, 44, [
    { category: "ดีมาก", min: 21, max: null },
    { category: "ดี", min: 14, max: 20 },
    { category: "ปานกลาง", min: 6, max: 13 },
    { category: "ต่ำ", min: -1, max: 5 },
    { category: "ต่ำมาก", min: null, max: -2 },
  ]),
  createBands("sit_and_reach", "˭ԧ", 45, 49, [
    { category: "ดีมาก", min: 20, max: null },
    { category: "ดี", min: 13, max: 19 },
    { category: "ปานกลาง", min: 6, max: 12 },
    { category: "ต่ำ", min: -1, max: 5 },
    { category: "ต่ำมาก", min: null, max: -2 },
  ]),
  createBands("sit_and_reach", "˭ԧ", 50, 54, [
    { category: "ดีมาก", min: 18, max: null },
    { category: "ดี", min: 11, max: 17 },
    { category: "ปานกลาง", min: 4, max: 10 },
    { category: "ต่ำ", min: -2, max: 3 },
    { category: "ต่ำมาก", min: null, max: -3 },
  ]),
  createBands("sit_and_reach", "˭ԧ", 55, 59, [
    { category: "ดีมาก", min: 18, max: null },
    { category: "ดี", min: 11, max: 17 },
    { category: "ปานกลาง", min: 4, max: 10 },
    { category: "ต่ำ", min: -3, max: 3 },
    { category: "ต่ำมาก", min: null, max: -4 },
  ]),
  // Sit and Reach – Male
  createBands("sit_and_reach", "male", 19, 24, [
    { category: "ดีมาก", min: 24, max: null },
    { category: "ดี", min: 17, max: 23 },
    { category: "ปานกลาง", min: 9, max: 16 },
    { category: "ต่ำ", min: 2, max: 8 },
    { category: "ต่ำมาก", min: null, max: 1 },
  ]),
  createBands("sit_and_reach", "male", 25, 29, [
    { category: "ดีมาก", min: 23, max: null },
    { category: "ดี", min: 16, max: 22 },
    { category: "ปานกลาง", min: 9, max: 15 },
    { category: "ต่ำ", min: 2, max: 8 },
    { category: "ต่ำมาก", min: null, max: 1 },
  ]),
  createBands("sit_and_reach", "male", 30, 34, [
    { category: "ดีมาก", min: 22, max: null },
    { category: "ดี", min: 15, max: 21 },
    { category: "ปานกลาง", min: 8, max: 14 },
    { category: "ต่ำ", min: 1, max: 7 },
    { category: "ต่ำมาก", min: null, max: 0 },
  ]),
  createBands("sit_and_reach", "male", 35, 39, [
    { category: "ดีมาก", min: 22, max: null },
    { category: "ดี", min: 15, max: 21 },
    { category: "ปานกลาง", min: 7, max: 14 },
    { category: "ต่ำ", min: 0, max: 6 },
    { category: "ต่ำมาก", min: null, max: -1 },
  ]),
  createBands("sit_and_reach", "male", 40, 44, [
    { category: "ดีมาก", min: 20, max: null },
    { category: "ดี", min: 13, max: 19 },
    { category: "ปานกลาง", min: 6, max: 12 },
    { category: "ต่ำ", min: -1, max: 5 },
    { category: "ต่ำมาก", min: null, max: -2 },
  ]),
  createBands("sit_and_reach", "male", 45, 49, [
    { category: "ดีมาก", min: 19, max: null },
    { category: "ดี", min: 12, max: 18 },
    { category: "ปานกลาง", min: 4, max: 11 },
    { category: "ต่ำ", min: -3, max: 3 },
    { category: "ต่ำมาก", min: null, max: -4 },
  ]),
  createBands("sit_and_reach", "male", 50, 54, [
    { category: "ดีมาก", min: 18, max: null },
    { category: "ดี", min: 11, max: 17 },
    { category: "ปานกลาง", min: 3, max: 10 },
    { category: "ต่ำ", min: -4, max: 2 },
    { category: "ต่ำมาก", min: null, max: -5 },
  ]),
  createBands("sit_and_reach", "male", 55, 59, [
    { category: "ดีมาก", min: 17, max: null },
    { category: "ดี", min: 10, max: 16 },
    { category: "ปานกลาง", min: 2, max: 9 },
    { category: "ต่ำ", min: -5, max: 1 },
    { category: "ต่ำมาก", min: null, max: -6 },
  ]),
  // Hand Grip Strength – Male
  createBands("hand_grip", "male", 19, 24, [
    { category: "ดีมาก", min: 0.8, max: null },
    { category: "ดี", min: 0.7, max: 0.79 },
    { category: "ปานกลาง", min: 0.61, max: 0.69 },
    { category: "ต่ำ", min: 0.51, max: 0.6 },
    { category: "ต่ำมาก", min: null, max: 0.5 },
  ]),
  createBands("hand_grip", "male", 25, 29, [
    { category: "ดีมาก", min: 0.81, max: null },
    { category: "ดี", min: 0.71, max: 0.8 },
    { category: "ปานกลาง", min: 0.62, max: 0.7 },
    { category: "ต่ำ", min: 0.52, max: 0.61 },
    { category: "ต่ำมาก", min: null, max: 0.51 },
  ]),
  createBands("hand_grip", "male", 30, 34, [
    { category: "ดีมาก", min: 0.8, max: null },
    { category: "ดี", min: 0.71, max: 0.79 },
    { category: "ปานกลาง", min: 0.62, max: 0.7 },
    { category: "ต่ำ", min: 0.53, max: 0.61 },
    { category: "ต่ำมาก", min: null, max: 0.52 },
  ]),
  createBands("hand_grip", "male", 35, 39, [
    { category: "ดีมาก", min: 0.78, max: null },
    { category: "ดี", min: 0.69, max: 0.77 },
    { category: "ปานกลาง", min: 0.6, max: 0.68 },
    { category: "ต่ำ", min: 0.51, max: 0.59 },
    { category: "ต่ำมาก", min: null, max: 0.5 },
  ]),
  createBands("hand_grip", "male", 40, 44, [
    { category: "ดีมาก", min: 0.73, max: null },
    { category: "ดี", min: 0.63, max: 0.72 },
    { category: "ปานกลาง", min: 0.52, max: 0.62 },
    { category: "ต่ำ", min: 0.42, max: 0.51 },
    { category: "ต่ำมาก", min: null, max: 0.41 },
  ]),
  createBands("hand_grip", "male", 45, 49, [
    { category: "ดีมาก", min: 0.72, max: null },
    { category: "ดี", min: 0.61, max: 0.71 },
    { category: "ปานกลาง", min: 0.5, max: 0.6 },
    { category: "ต่ำ", min: 0.37, max: 0.49 },
    { category: "ต่ำมาก", min: null, max: 0.36 },
  ]),
  createBands("hand_grip", "male", 50, 54, [
    { category: "ดีมาก", min: 0.69, max: null },
    { category: "ดี", min: 0.59, max: 0.68 },
    { category: "ปานกลาง", min: 0.48, max: 0.58 },
    { category: "ต่ำ", min: 0.36, max: 0.47 },
    { category: "ต่ำมาก", min: null, max: 0.35 },
  ]),
  createBands("hand_grip", "male", 55, 59, [
    { category: "ดีมาก", min: 0.69, max: null },
    { category: "ดี", min: 0.58, max: 0.68 },
    { category: "ปานกลาง", min: 0.47, max: 0.57 },
    { category: "ต่ำ", min: 0.35, max: 0.46 },
    { category: "ต่ำมาก", min: null, max: 0.34 },
  ]),
  // Hand Grip Strength – Female
  createBands("hand_grip", "˭ԧ", 19, 24, [
    { category: "ดีมาก", min: 0.64, max: null },
    { category: "ดี", min: 0.56, max: 0.63 },
    { category: "ปานกลาง", min: 0.49, max: 0.55 },
    { category: "ต่ำ", min: 0.41, max: 0.48 },
    { category: "ต่ำมาก", min: null, max: 0.4 },
  ]),
  createBands("hand_grip", "˭ԧ", 25, 29, [
    { category: "ดีมาก", min: 0.68, max: null },
    { category: "ดี", min: 0.59, max: 0.67 },
    { category: "ปานกลาง", min: 0.5, max: 0.58 },
    { category: "ต่ำ", min: 0.41, max: 0.49 },
    { category: "ต่ำมาก", min: null, max: 0.4 },
  ]),
  createBands("hand_grip", "˭ԧ", 30, 34, [
    { category: "ดีมาก", min: 0.69, max: null },
    { category: "ดี", min: 0.63, max: 0.68 },
    { category: "ปานกลาง", min: 0.53, max: 0.62 },
    { category: "ต่ำ", min: 0.43, max: 0.52 },
    { category: "ต่ำมาก", min: null, max: 0.42 },
  ]),
  createBands("hand_grip", "˭ԧ", 35, 39, [
    { category: "ดีมาก", min: 0.63, max: null },
    { category: "ดี", min: 0.55, max: 0.62 },
    { category: "ปานกลาง", min: 0.46, max: 0.54 },
    { category: "ต่ำ", min: 0.38, max: 0.45 },
    { category: "ต่ำมาก", min: null, max: 0.37 },
  ]),
  createBands("hand_grip", "˭ԧ", 40, 44, [
    { category: "ดีมาก", min: 0.62, max: null },
    { category: "ดี", min: 0.54, max: 0.61 },
    { category: "ปานกลาง", min: 0.45, max: 0.53 },
    { category: "ต่ำ", min: 0.37, max: 0.44 },
    { category: "ต่ำมาก", min: null, max: 0.36 },
  ]),
  createBands("hand_grip", "˭ԧ", 45, 49, [
    { category: "ดีมาก", min: 0.61, max: null },
    { category: "ดี", min: 0.53, max: 0.6 },
    { category: "ปานกลาง", min: 0.44, max: 0.52 },
    { category: "ต่ำ", min: 0.36, max: 0.43 },
    { category: "ต่ำมาก", min: null, max: 0.35 },
  ]),
  createBands("hand_grip", "˭ԧ", 50, 54, [
    { category: "ดีมาก", min: 0.54, max: null },
    { category: "ดี", min: 0.47, max: 0.53 },
    { category: "ปานกลาง", min: 0.4, max: 0.46 },
    { category: "ต่ำ", min: 0.33, max: 0.39 },
    { category: "ต่ำมาก", min: null, max: 0.32 },
  ]),
  createBands("hand_grip", "˭ԧ", 55, 59, [
    { category: "ดีมาก", min: 0.52, max: null },
    { category: "ดี", min: 0.46, max: 0.51 },
    { category: "ปานกลาง", min: 0.39, max: 0.45 },
    { category: "ต่ำ", min: 0.31, max: 0.38 },
    { category: "ต่ำมาก", min: null, max: 0.3 },
  ]),
  // Chair Stand – Male
  createBands("chair_stand", "male", 19, 24, [
    { category: "ดีมาก", min: 54, max: null },
    { category: "ดี", min: 46, max: 53 },
    { category: "ปานกลาง", min: 39, max: 45 },
    { category: "ต่ำ", min: 32, max: 38 },
    { category: "ต่ำมาก", min: null, max: 31 },
  ]),
  createBands("chair_stand", "male", 25, 29, [
    { category: "ดีมาก", min: 53, max: null },
    { category: "ดี", min: 47, max: 52 },
    { category: "ปานกลาง", min: 39, max: 46 },
    { category: "ต่ำ", min: 31, max: 38 },
    { category: "ต่ำมาก", min: null, max: 30 },
  ]),
  createBands("chair_stand", "male", 30, 34, [
    { category: "ดีมาก", min: 52, max: null },
    { category: "ดี", min: 43, max: 51 },
    { category: "ปานกลาง", min: 34, max: 42 },
    { category: "ต่ำ", min: 26, max: 33 },
    { category: "ต่ำมาก", min: null, max: 25 },
  ]),
  createBands("chair_stand", "male", 35, 39, [
    { category: "ดีมาก", min: 50, max: null },
    { category: "ดี", min: 42, max: 49 },
    { category: "ปานกลาง", min: 34, max: 41 },
    { category: "ต่ำ", min: 25, max: 33 },
    { category: "ต่ำมาก", min: null, max: 24 },
  ]),
  createBands("chair_stand", "male", 40, 44, [
    { category: "ดีมาก", min: 48, max: null },
    { category: "ดี", min: 41, max: 47 },
    { category: "ปานกลาง", min: 33, max: 40 },
    { category: "ต่ำ", min: 25, max: 32 },
    { category: "ต่ำมาก", min: null, max: 24 },
  ]),
  createBands("chair_stand", "male", 45, 49, [
    { category: "ดีมาก", min: 46, max: null },
    { category: "ดี", min: 38, max: 45 },
    { category: "ปานกลาง", min: 30, max: 37 },
    { category: "ต่ำ", min: 23, max: 29 },
    { category: "ต่ำมาก", min: null, max: 22 },
  ]),
  createBands("chair_stand", "male", 50, 54, [
    { category: "ดีมาก", min: 43, max: null },
    { category: "ดี", min: 36, max: 42 },
    { category: "ปานกลาง", min: 28, max: 35 },
    { category: "ต่ำ", min: 20, max: 27 },
    { category: "ต่ำมาก", min: null, max: 19 },
  ]),
  createBands("chair_stand", "male", 55, 59, [
    { category: "ดีมาก", min: 41, max: null },
    { category: "ดี", min: 34, max: 40 },
    { category: "ปานกลาง", min: 26, max: 33 },
    { category: "ต่ำ", min: 19, max: 25 },
    { category: "ต่ำมาก", min: null, max: 18 },
  ]),
  // Chair Stand � Female
  createBands("chair_stand", "˭ԧ", 19, 24, [
    { category: "���ҡ", min: 49, max: null },
    { category: "��", min: 41, max: 48 },
    { category: "�ҹ��ҧ", min: 33, max: 40 },
    { category: "���", min: 25, max: 32 },
    { category: "����ҡ", min: null, max: 24 },
  ]),
  createBands("chair_stand", "˭ԧ", 25, 29, [
    { category: "���ҡ", min: 46, max: null },
    { category: "��", min: 39, max: 45 },
    { category: "�ҹ��ҧ", min: 31, max: 38 },
    { category: "���", min: 24, max: 30 },
    { category: "����ҡ", min: null, max: 23 },
  ]),
  createBands("chair_stand", "˭ԧ", 30, 34, [
    { category: "���ҡ", min: 45, max: null },
    { category: "��", min: 38, max: 44 },
    { category: "�ҹ��ҧ", min: 30, max: 37 },
    { category: "���", min: 23, max: 29 },
    { category: "����ҡ", min: null, max: 22 },
  ]),
  createBands("chair_stand", "˭ԧ", 35, 39, [
    { category: "���ҡ", min: 43, max: null },
    { category: "��", min: 36, max: 42 },
    { category: "�ҹ��ҧ", min: 29, max: 35 },
    { category: "���", min: 22, max: 28 },
    { category: "����ҡ", min: null, max: 21 },
  ]),
  createBands("chair_stand", "˭ԧ", 40, 44, [
    { category: "���ҡ", min: 41, max: null },
    { category: "��", min: 34, max: 40 },
    { category: "�ҹ��ҧ", min: 27, max: 33 },
    { category: "���", min: 21, max: 26 },
    { category: "����ҡ", min: null, max: 20 },
  ]),
  createBands("chair_stand", "˭ԧ", 45, 49, [
    { category: "���ҡ", min: 36, max: null },
    { category: "��", min: 29, max: 35 },
    { category: "�ҹ��ҧ", min: 23, max: 28 },
    { category: "���", min: 17, max: 22 },
    { category: "����ҡ", min: null, max: 16 },
  ]),
  createBands("chair_stand", "˭ԧ", 50, 54, [
    { category: "���ҡ", min: 31, max: null },
    { category: "��", min: 25, max: 30 },
    { category: "�ҹ��ҧ", min: 19, max: 24 },
    { category: "���", min: 13, max: 18 },
    { category: "����ҡ", min: null, max: 12 },
  ]),
  createBands("chair_stand", "˭ԧ", 55, 59, [
    { category: "���ҡ", min: 30, max: null },
    { category: "��", min: 24, max: 29 },
    { category: "�ҹ��ҧ", min: 18, max: 23 },
    { category: "���", min: 12, max: 17 },
    { category: "����ҡ", min: null, max: 11 },
  ]),
  // Step Up and Down � Male
  createBands("step_up", "male", 19, 24, [
    { category: "���ҡ", min: 187, max: null },
    { category: "��", min: 164, max: 186 },
    { category: "�ҹ��ҧ", min: 141, max: 163 },
    { category: "���", min: 118, max: 140 },
    { category: "����ҡ", min: null, max: 117 },
  ]),
  createBands("step_up", "male", 25, 29, [
    { category: "���ҡ", min: 184, max: null },
    { category: "��", min: 161, max: 183 },
    { category: "�ҹ��ҧ", min: 138, max: 160 },
    { category: "���", min: 114, max: 137 },
    { category: "����ҡ", min: null, max: 113 },
  ]),
  createBands("step_up", "male", 30, 34, [
    { category: "���ҡ", min: 181, max: null },
    { category: "��", min: 158, max: 180 },
    { category: "�ҹ��ҧ", min: 134, max: 157 },
    { category: "���", min: 111, max: 133 },
    { category: "����ҡ", min: null, max: 110 },
  ]),
  createBands("step_up", "male", 35, 39, [
    { category: "���ҡ", min: 179, max: null },
    { category: "��", min: 155, max: 178 },
    { category: "�ҹ��ҧ", min: 132, max: 154 },
    { category: "���", min: 108, max: 131 },
    { category: "����ҡ", min: null, max: 107 },
  ]),
  createBands("step_up", "male", 40, 44, [
    { category: "���ҡ", min: 179, max: null },
    { category: "��", min: 153, max: 178 },
    { category: "�ҹ��ҧ", min: 128, max: 152 },
    { category: "���", min: 102, max: 127 },
    { category: "����ҡ", min: null, max: 101 },
  ]),
  createBands("step_up", "male", 45, 49, [
    { category: "���ҡ", min: 177, max: null },
    { category: "��", min: 152, max: 176 },
    { category: "�ҹ��ҧ", min: 127, max: 151 },
    { category: "���", min: 101, max: 126 },
    { category: "����ҡ", min: null, max: 100 },
  ]),
  createBands("step_up", "male", 50, 54, [
    { category: "���ҡ", min: 175, max: null },
    { category: "��", min: 150, max: 174 },
    { category: "�ҹ��ҧ", min: 125, max: 149 },
    { category: "���", min: 100, max: 124 },
    { category: "����ҡ", min: null, max: 99 },
  ]),
  createBands("step_up", "male", 55, 59, [
    { category: "���ҡ", min: 174, max: null },
    { category: "��", min: 149, max: 173 },
    { category: "�ҹ��ҧ", min: 123, max: 148 },
    { category: "���", min: 97, max: 122 },
    { category: "����ҡ", min: null, max: 96 },
  ]),
  // Step Up and Down � Female
  createBands("step_up", "˭ԧ", 19, 24, [
    { category: "���ҡ", min: 178, max: null },
    { category: "��", min: 155, max: 177 },
    { category: "�ҹ��ҧ", min: 133, max: 154 },
    { category: "���", min: 110, max: 132 },
    { category: "����ҡ", min: null, max: 109 },
  ]),
  createBands("step_up", "˭ԧ", 25, 29, [
    { category: "���ҡ", min: 177, max: null },
    { category: "��", min: 153, max: 176 },
    { category: "�ҹ��ҧ", min: 129, max: 152 },
    { category: "���", min: 105, max: 128 },
    { category: "����ҡ", min: null, max: 104 },
  ]),
  createBands("step_up", "˭ԧ", 30, 34, [
    { category: "���ҡ", min: 176, max: null },
    { category: "��", min: 150, max: 175 },
    { category: "�ҹ��ҧ", min: 124, max: 149 },
    { category: "���", min: 98, max: 123 },
    { category: "����ҡ", min: null, max: 97 },
  ]),
  createBands("step_up", "˭ԧ", 35, 39, [
    { category: "���ҡ", min: 173, max: null },
    { category: "��", min: 148, max: 172 },
    { category: "�ҹ��ҧ", min: 123, max: 147 },
    { category: "���", min: 98, max: 122 },
    { category: "����ҡ", min: null, max: 97 },
  ]),
  createBands("step_up", "˭ԧ", 40, 44, [
    { category: "���ҡ", min: 171, max: null },
    { category: "��", min: 147, max: 170 },
    { category: "�ҹ��ҧ", min: 122, max: 146 },
    { category: "���", min: 97, max: 121 },
    { category: "����ҡ", min: null, max: 96 },
  ]),
  createBands("step_up", "˭ԧ", 45, 49, [
    { category: "���ҡ", min: 171, max: null },
    { category: "��", min: 145, max: 170 },
    { category: "�ҹ��ҧ", min: 119, max: 144 },
    { category: "���", min: 94, max: 118 },
    { category: "����ҡ", min: null, max: 93 },
  ]),
  createBands("step_up", "˭ԧ", 50, 54, [
    { category: "���ҡ", min: 170, max: null },
    { category: "��", min: 143, max: 169 },
    { category: "�ҹ��ҧ", min: 115, max: 142 },
    { category: "���", min: 88, max: 114 },
    { category: "����ҡ", min: null, max: 87 },
  ]),
  createBands("step_up", "˭ԧ", 55, 59, [
    { category: "���ҡ", min: 164, max: null },
    { category: "��", min: 138, max: 163 },
    { category: "�ҹ��ҧ", min: 111, max: 137 },
    { category: "���", min: 84, max: 110 },
    { category: "����ҡ", min: null, max: 83 },
  ]),
];

function createBands(testType, gender, ageMin, ageMax, bands) {
  return { testType, gender, ageMin, ageMax, bands };
}
