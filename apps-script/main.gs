/**
 * WTH Fitness App – Google Apps Script backend (fixed)
 * - REST-style API for Next.js frontend using Google Sheets
 * - Deploy as Web App: Execute as you / Anyone with the link
 */

const CONFIG = {
  SHEET_ID: PropertiesService.getScriptProperties().getProperty("SHEET_ID"),
  TOKEN_TTL_HOURS: 12,
};

const SHEET_NAMES = {
  USERS: "Users",
  CLASSES: "Classes",
  TEST_RESULTS: "TestResults",
  STANDARDS: "Standards",
  BODY_MEASUREMENTS: "BodyMeasurements",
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
  BodyMeasurements: [
    "id",
    "user_id",
    "phase",
    "recorded_at",
    "muscular_strength",
    "muscular_endurance",
    "flexibility",
    "bmi",
    "cardio_respiratory_endurance",
    "weight",
    "height",
    "pulse",
    "neck",
    "shoulder_left",
    "shoulder_right",
    "upper_arm_left",
    "upper_arm_right",
    "wrist_left",
    "wrist_right",
    "chest",
    "abdomen",
    "waist",
    "hip",
    "thigh_left",
    "thigh_right",
    "calf_left",
    "calf_right",
    "ankle_left",
    "ankle_right",
    "notes",
  ],
};

// Helper: map sheet-name -> headers (for safe lookup)
const HEADERS_BY_SHEET = {
  [SHEET_NAMES.USERS]: HEADERS.Users,
  [SHEET_NAMES.CLASSES]: HEADERS.Classes,
  [SHEET_NAMES.TEST_RESULTS]: HEADERS.TestResults,
  [SHEET_NAMES.STANDARDS]: HEADERS.Standards,
  [SHEET_NAMES.BODY_MEASUREMENTS]: HEADERS.BodyMeasurements,
};

const BODY_MEASUREMENT_FIELDS = [
  { sheetKey: "muscular_strength", responseKey: "muscularStrength", label: "Muscular Strength" },
  { sheetKey: "muscular_endurance", responseKey: "muscularEndurance", label: "Muscular Endurance" },
  { sheetKey: "flexibility", responseKey: "flexibility", label: "Flexibility" },
  { sheetKey: "bmi", responseKey: "bmi", label: "BMI" },
  { sheetKey: "cardio_respiratory_endurance", responseKey: "cardioRespiratoryEndurance", label: "Cardio-Respiratory Endurance" },
  { sheetKey: "weight", responseKey: "weight", label: "น้ำหนัก" },
  { sheetKey: "height", responseKey: "height", label: "ส่วนสูง" },
  { sheetKey: "pulse", responseKey: "pulse", label: "ชีพจร" },
  { sheetKey: "neck", responseKey: "neck", label: "รอบคอ" },
  { sheetKey: "shoulder_left", responseKey: "shoulderLeft", label: "หัวไหล่ (ซ้าย)" },
  { sheetKey: "shoulder_right", responseKey: "shoulderRight", label: "หัวไหล่ (ขวา)" },
  { sheetKey: "upper_arm_left", responseKey: "upperArmLeft", label: "แขนท่อนบน (ซ้าย)" },
  { sheetKey: "upper_arm_right", responseKey: "upperArmRight", label: "แขนท่อนบน (ขวา)" },
  { sheetKey: "wrist_left", responseKey: "wristLeft", label: "ข้อมือ (ซ้าย)" },
  { sheetKey: "wrist_right", responseKey: "wristRight", label: "ข้อมือ (ขวา)" },
  { sheetKey: "chest", responseKey: "chest", label: "รอบอก" },
  { sheetKey: "abdomen", responseKey: "abdomen", label: "หน้าท้อง" },
  { sheetKey: "waist", responseKey: "waist", label: "รอบเอว" },
  { sheetKey: "hip", responseKey: "hip", label: "รอบสะโพก" },
  { sheetKey: "thigh_left", responseKey: "thighLeft", label: "ต้นขา (ซ้าย)" },
  { sheetKey: "thigh_right", responseKey: "thighRight", label: "ต้นขา (ขวา)" },
  { sheetKey: "calf_left", responseKey: "calfLeft", label: "น่อง (ซ้าย)" },
  { sheetKey: "calf_right", responseKey: "calfRight", label: "น่อง (ขวา)" },
  { sheetKey: "ankle_left", responseKey: "ankleLeft", label: "ข้อเท้า (ซ้าย)" },
  { sheetKey: "ankle_right", responseKey: "ankleRight", label: "ข้อเท้า (ขวา)" },
  { sheetKey: "notes", responseKey: "notes", label: "หมายเหตุ" },
];


/** CORS */
function doOptions(e) {
  // Apps Script ไม่รองรับ setHeader กับ TextOutput
  // ให้ตอบ 200 เฉย ๆ พอ
  const out = ContentService.createTextOutput("OK")
    .setMimeType(ContentService.MimeType.TEXT);
  return addCorsHeaders(out);
}

function doGet(e) {
  return handleRequest("GET", e);
}
function doPost(e) {
  return handleRequest("POST", e);
}

// ===============================================================
// --- ✅ สร้างหัวตารางทั้งหมด (รันครั้งแรกตั้งค่าสีต) ---
// ===============================================================
function initializeSheetHeaders() {
  const sheets = Object.values(SHEET_NAMES); // ["Users","Classes",...]
  sheets.forEach((sheetName) => {
    const headers = HEADERS_BY_SHEET[sheetName];
    try {
      const sheet = getSheet(sheetName);
      if (headers && headers.length > 0) {
        sheet.clear();
        sheet.appendRow(headers);
        Logger.log(`Headers created for sheet: ${sheetName}`);
      } else {
        Logger.log(`No headers mapping for sheet: ${sheetName}`);
      }
    } catch (error) {
      Logger.log(
        `Error setting up sheet "${sheetName}": ${error.message}. Ensure the sheet exists.`,
      );
    }
  });
}

// ===============================================================
// --- ✅ สร้าง Admin User เริ่มต้น ---
// ===============================================================
function createDefaultAdmin() {
  const users = listUsers();
  const adminEmail = "admin@wth.ac.th";
  
  // เช็คว่ามี admin อยู่แล้วหรือไม่
  if (users.find(u => u.email === adminEmail)) {
    Logger.log("Admin user already exists");
    return;
  }

  const now = new Date().toISOString();
  const adminUser = {
    id: generateId(),
    role: "instructor",
    full_name: "Admin123",
    email: adminEmail,
    password_hash: hashPassword("WTH456"),
    gender: "ชาย",
    birthdate: "1980-01-01",
    class_id: "",
    created_at: now,
    updated_at: now,
  };

  appendRow(SHEET_NAMES.USERS, HEADERS.Users, adminUser);
  Logger.log("Default admin user created successfully");
}

// ฟังก์ชันรัน setup ทั้งหมด
function setupApplication() {
  initializeSheetHeaders();
  createDefaultAdmin();
  Logger.log("Application setup completed");
}

function handleRequest(method, e) {
  try {
    const action = (e?.parameter?.action || "").trim();
    if (!action) return respondError("Missing action parameter", 400);

    // API Key from query ?key=... or header Authorization: Bearer <API_KEY>
    let apiKey = (e?.parameter?.key || "").trim();
    if (!apiKey) {
      const auth = e?.parameter?.authorization || e?.headers?.Authorization || e?.headers?.authorization;
      if (auth && String(auth).toLowerCase().startsWith("bearer ")) {
        apiKey = String(auth).slice(7).trim();
      }
    }
    if (!verifyApiKey(apiKey)) return respondError("Unauthorized", 401);

    const payload = method === "POST" ? parseJsonSafe(e?.postData?.contents) || {} : {};
    const token =
      method === "POST" ? payload?.token || e?.parameter?.token : e?.parameter?.token;

    switch (action) {
      case "ping":
        return respond({ message: "pong" });

      case "sendOTP":
        return respond(sendOTP(payload));

      case "verifyOTP":
        return respond(verifyOTP(payload));

      case "register":
        return respond(registerUser(payload));

      case "login":
        return respond(loginUser(payload));

      case "createClass":
        return respond(
          requireAuth(token, "instructor", (user) => createClass(user, payload)),
        );

      case "joinClass":
        return respond(
          requireAuth(token, "student", (user) => joinClass(user, payload)),
        );

      case "recordTest":
        return respond(requireAuth(token, null, (user) => recordTest(user, payload)));

      case "studentDashboard":
        return respond(
          requireAuth(token, "student", (user) => getStudentDashboard(user)),
        );

      case "recordBodyMeasurements":
        return respond(
          requireAuth(token, null, (user) =>
            recordBodyMeasurements(user, payload),
          ),
        );

      case "getBodyMeasurements":
        return respond(
          requireAuth(token, null, (user) => getBodyMeasurements(user)),
        );

      case "instructorDashboard":
        return respond(
          requireAuth(token, "instructor", (user) =>
            getInstructorDashboard(user, e?.parameter?.classId),
          ),
        );

      case "getClassStudents":
        return respond(
          requireAuth(token, "instructor", (user) =>
            getClassStudents(user, e?.parameter?.classId),
          ),
        );

      case "standards":
        return respond(requireAuth(token, null, () => listStandards()));

      case "updateStandard":
        return respond(
          requireAuth(token, "instructor", (user) =>
            updateStandard(user, payload),
          ),
        );

      case "deleteStandard":
        return respond(
          requireAuth(token, "instructor", (user) =>
            deleteStandard(user, e?.parameter?.standardId),
          ),
        );

      case "createStandard":
        return respond(
          requireAuth(token, "instructor", (user) =>
            createStandard(user, payload),
          ),
        );

      case "importStudents":
        return respond(
          requireAuth(token, "instructor", (user) =>
            importStudents(user, payload),
          ),
        );

      case "createRosterTemplate":
        return respond(
          requireAuth(token, "instructor", (user) =>
            createRosterTemplate(user, payload),
          ),
        );

      case "changePassword":
        return respond(
          requireAuth(token, null, (user) =>
            changePassword(user, payload),
          ),
        );

      default:
        return respondError(`Unsupported action: ${action}`, 404);
    }
  } catch (error) {
    Logger.log(error);
    return respondError(error?.message || "Unexpected error", 500);
  }
}

function addCorsHeaders(output) {
  // Google Apps Script ไม่รองรับ setHeader กับ TextOutput
  // แต่เราสามารถใส่ headers ใน response ได้ด้วยการใช้ HtmlOutput
  return output;
}

function respond(data) {
  const output = ContentService.createTextOutput(
    JSON.stringify({ success: true, data })
  ).setMimeType(ContentService.MimeType.JSON);
  return addCorsHeaders(output);
}

function respondError(message, status) {
  const output = ContentService.createTextOutput(
    JSON.stringify({ success: false, error: message, status: status || 500 })
  ).setMimeType(ContentService.MimeType.JSON);
  return addCorsHeaders(output);
}

function parseJsonSafe(body) {
  try {
    return body ? JSON.parse(body) : null;
  } catch (_) {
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
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  return sheet;
}

function verifyApiKey(apiKey) {
  const stored = getProperty("API_KEY");
  // หากไม่ได้ตั้งค่า API_KEY ใน Script Properties ให้เปิดเสรี
  if (!stored) {
    Logger.log("API_KEY not set in Script Properties - allowing all requests");
    return true;
  }
  // หากมี API_KEY ให้เช็คตรงกัน
  return Boolean(apiKey) && apiKey === stored;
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

function generateTempPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789";
  let password = "";
  for (let i = 0; i < 6; i += 1) {
    password += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
  }
  return password;
}

function sendStudentCredentialEmail(student, klass, instructor) {
  const appBaseUrl = getProperty("APP_BASE_URL") || "https://wthfitness.app";
  const senderName = getProperty("EMAIL_SENDER_NAME") || "WTH Fitness App";
  const instructorName = instructor?.full_name || instructor?.fullName || "ครูผู้สอน";
  const className = klass?.class_name || klass?.className || klass?.class_code || "";
  const loginUrl = appBaseUrl.startsWith("http") ? appBaseUrl : `https://${appBaseUrl}`;
  const subject = `บัญชีเข้าใช้งาน WTH Fitness App (${className})`;
  const plainBody =
    `สวัสดี ${student.firstName} ${student.lastName}\n\n` +
    `ครู ${instructorName} ได้สร้างบัญชีเข้าใช้งาน WTH Fitness App ให้กับคุณสำหรับชั้นเรียน ${className}.\n\n` +
    `อีเมล: ${student.email}\n` +
    `รหัสผ่านชั่วคราว: ${student.password}\n\n` +
    `เข้าสู่ระบบที่: ${loginUrl}\n\n` +
    `กรุณาเข้าสู่ระบบและเปลี่ยนรหัสผ่านของคุณทันทีเพื่อความปลอดภัย หากไม่สามารถเข้าสู่ระบบได้ให้ติดต่อครูผู้สอนครับ/ค่ะ`;

  const htmlBody = `
    <p>สวัสดี <strong>${student.firstName} ${student.lastName}</strong>,</p>
    <p>ครู <strong>${instructorName}</strong> ได้สร้างบัญชี WTH Fitness App ให้กับคุณสำหรับชั้นเรียน <strong>${className}</strong>.</p>
    <p>
      <strong>อีเมล:</strong> ${student.email}<br/>
      <strong>รหัสผ่านชั่วคราว:</strong> ${student.password}
    </p>
    <p>
      <a href="${loginUrl}" target="_blank" style="display:inline-block;padding:10px 18px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:6px;">เข้าสู่ระบบ WTH Fitness App</a>
    </p>
    <p>กรุณาเข้าสู่ระบบและเปลี่ยนรหัสผ่านทันทีเพื่อความปลอดภัย หากพบปัญหาให้ติดต่อครูผู้สอน</p>
    <p>ขอบคุณ,<br/>${senderName}</p>
  `;

  try {
    GmailApp.sendEmail(student.email, subject, plainBody, {
      name: senderName,
      htmlBody,
    });
    return true;
  } catch (error) {
    Logger.log(`ส่งอีเมลแจ้งรหัสผ่านให้ ${student.email} ไม่สำเร็จ: ${error.message}`);
    return false;
  }
}

function hashPassword(password) {
  const pepper = getProperty("PASSWORD_PEPPER");
  if (!pepper) throw new Error("PASSWORD_PEPPER script property is not set");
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
  return (
    Utilities.base64EncodeWebSafe(payloadString) +
    "." +
    Utilities.base64EncodeWebSafe(signature)
  );
}

function decodeToken(token) {
  if (!token || token.indexOf(".") === -1) throw new Error("Invalid token");
  const [payloadPart, signaturePart] = token.split(".");
  const payloadString = Utilities.newBlob(
    Utilities.base64DecodeWebSafe(payloadPart),
  ).getDataAsString();
  const expectedSignature = Utilities.base64EncodeWebSafe(
    Utilities.computeHmacSha256Signature(payloadString, getTokenSecret()),
  );
  if (expectedSignature !== signaturePart) throw new Error("Invalid token signature");
  const payload = JSON.parse(payloadString);
  if (Date.now() > payload.exp) throw new Error("Token expired");
  return payload;
}

function requireAuth(token, role, handler) {
  if (!token) throw new Error("Missing token");
  const payload = decodeToken(token);
  const user = findUserById(payload.userId);
  if (!user) throw new Error("User not found");
  if (role && user.role !== role) throw new Error("Insufficient permissions");
  return handler(user);
}

/** Normalize gender to 'male' | 'female' */
function normalizeGender(g) {
  const s = String(g || "").trim().toLowerCase();
  if (["ชาย", "male", "m"].includes(s)) return "male";
  if (["หญิง", "female", "f", "หญิงสาว"].includes(s)) return "female";
  return s || "male"; // default
}

// ===============================================================
// --- ✅ ระบบ OTP สำหรับการสมัครสมาชิก ---
// ===============================================================
function sendOTP(input) {
  const rawEmail = input?.email;
  if (!rawEmail) throw new Error("กรุณากรอกอีเมล");

  const email = String(rawEmail).trim().toLowerCase();
  if (!email) throw new Error("กรุณากรอกอีเมลให้ถูกต้อง");

  const users = listUsers();
  if (users.find((u) => String(u.email).toLowerCase() === email)) {
    throw new Error("อีเมลถูกใช้แล้ว");
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expireTime = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  const properties = PropertiesService.getScriptProperties();
  properties.setProperty(`otp_${email}`, JSON.stringify({
    code: otp,
    expires: expireTime,
  }));
  properties.deleteProperty(`otp_verified_${email}`);

  try {
    MailApp.sendEmail({
      to: email,
      subject: "รหัส OTP สำหรับสมัครสมาชิก WTH Fitness App",
      htmlBody: `
        <h2>รหัส OTP ของคุณ</h2>
        <p>รหัส OTP สำหรับยืนยันการสมัครสมาชิก: <strong>${otp}</strong></p>
        <p>รหัสนี้จะหมดอายุใน 10 นาที</p>
        <p>กรุณาอย่าแชร์รหัสนี้กับผู้อื่น</p>
      `
    });
    
    return { message: "ส่งรหัส OTP ไปยังอีเมลของคุณแล้ว" };
  } catch (error) {
    Logger.log("Error sending OTP email: " + error.message);
    throw new Error("ไม่สามารถส่งอีเมล OTP ได้ กรุณาตรวจสอบอีเมลและลองใหม่");
  }
}

function verifyOTP(input) {
  const rawEmail = input?.email;
  const otp = input?.otp;
  if (!rawEmail || !otp) throw new Error("กรุณากรอกอีเมลและรหัส OTP");

  const email = String(rawEmail).trim().toLowerCase();
  if (!email) throw new Error("กรุณากรอกอีเมลให้ถูกต้อง");

  const properties = PropertiesService.getScriptProperties();
  const storedOTPData = properties.getProperty(`otp_${email}`);

  if (!storedOTPData) {
    throw new Error("ไม่พบรหัส OTP หรือหมดอายุแล้ว");
  }

  const otpData = JSON.parse(storedOTPData);
  const now = new Date();
  const nowIso = now.toISOString();

  if (nowIso > otpData.expires) {
    properties.deleteProperty(`otp_${email}`);
    throw new Error("รหัส OTP หมดอายุแล้ว กรุณาขอรหัสใหม่");
  }

  if (otp !== otpData.code) {
    throw new Error("รหัส OTP ไม่ถูกต้อง");
  }

  properties.deleteProperty(`otp_${email}`);
  properties.setProperty(
    `otp_verified_${email}`,
    JSON.stringify({
      verifiedAt: nowIso,
      expires: new Date(now.getTime() + 30 * 60 * 1000).toISOString(),
    }),
  );

  return { message: "ยืนยัน OTP สำเร็จ" };
}

function registerUser(input) {
  const {
    role,
    fullName,
    email: rawEmail,
    password,
    gender,
    birthdate,
    classCode,
    otpVerified,
  } = input;

  if (!role || !fullName || !rawEmail || !password || !gender || !birthdate) {
    throw new Error("กรอกข้อมูลไม่ครบ");
  }

  const email = String(rawEmail).trim().toLowerCase();
  if (!email) throw new Error("กรุณากรอกอีเมลให้ถูกต้อง");

  const properties = PropertiesService.getScriptProperties();

  const users = listUsers();
  if (users.find((u) => String(u.email).toLowerCase() === email)) {
    throw new Error("อีเมลถูกใช้แล้ว");
  }

  let classId = "";
  if (role === "student") {
    if (!otpVerified) {
      throw new Error("กรุณายืนยัน OTP ก่อนสมัครสมาชิก");
    }

    const verificationData = properties.getProperty(`otp_verified_${email}`);
    if (!verificationData) {
      throw new Error("ไม่พบการยืนยัน OTP กรุณาลองใหม่อีกครั้ง");
    }

    const parsedVerification = JSON.parse(verificationData);
    const nowIso = new Date().toISOString();
    if (parsedVerification.expires && nowIso > parsedVerification.expires) {
      properties.deleteProperty(`otp_verified_${email}`);
      throw new Error("การยืนยัน OTP หมดอายุแล้ว กรุณาขอรหัสใหม่");
    }

    properties.deleteProperty(`otp_verified_${email}`);

    if (!classCode) throw new Error("นักเรียนต้องกรอกรหัสชั้นเรียน");
    const klass = findClassByCode(classCode);
    if (!klass) throw new Error("ไม่พบรหัสชั้นเรียน");
    classId = klass.id;
  }

  const now = new Date().toISOString();
  const user = {
    id: generateId(),
    role,
    full_name: fullName,
    email,
    password_hash: hashPassword(password),
    gender: normalizeGender(gender),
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
  if (!email || !password) throw new Error("Missing credentials");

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
  if (!className) throw new Error("กรุณากรอกชื่อชั้นเรียน");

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
  if (!classCode) throw new Error("กรุณากรอกรหัสชั้นเรียน");
  const klass = findClassByCode(classCode);
  if (!klass) throw new Error("ไม่พบรหัสชั้นเรียน");
  updateUserClass(user.id, klass.id);
  return { classId: klass.id };
}

function createRosterTemplate(user, input) {
  const { classId, className, classCode } = input || {};

  const tz = Session.getScriptTimeZone() || "Asia/Bangkok";
  const timestamp = Utilities.formatDate(new Date(), tz, "yyyyMMdd_HHmm");
  const safeClassName = (className || "")
    .replace(/[\\/:*?"<>|]/g, " ")
    .trim();
  const baseName = safeClassName
    ? `แบบฟอร์มรวบรวมรายชื่อนักศึกษา_${safeClassName}`
    : "แบบฟอร์มรวบรวมรายชื่อนักศึกษา";
  const spreadsheetName = `${baseName}_${timestamp}`;

  const spreadsheet = SpreadsheetApp.create(spreadsheetName);
  const sheet = spreadsheet.getActiveSheet();
  sheet.setName("รายชื่อนักศึกษา");
  sheet.clear();

  const headers = [
    "studentId",
    "firstName",
    "lastName",
    "email",
    "gender",
    "birthdate",
  ];

  sheet.appendRow(headers);

  const sampleRows = [
    ["65012345", "สมชาย", "ใจดี", "somchai@example.com", "male", "2004-01-15"],
    ["65012346", "สมหญิง", "สวยงาม", "somying@example.com", "female", "2005-03-22"],
    ["65012347", "วิทยา", "เก่งมาก", "", "male", "2004-07-08"],
  ];
  sheet.getRange(2, 1, sampleRows.length, headers.length).setValues(sampleRows);

  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, headers.length)
    .setBackground("#1d4ed8")
    .setFontColor("#ffffff")
    .setFontWeight("bold")
    .setHorizontalAlignment("center");
  sheet.autoResizeColumns(1, headers.length);

  const instructions = [
    "กรุณากรอกข้อมูลตามหัวตารางและอย่าเปลี่ยนชื่อหัวตาราง",
    className ? `ชั้นเรียน: ${className}${classCode ? ` (${classCode})` : ""}` : "",
    classId ? `รหัสชั้นเรียนในระบบ: ${classId}` : "",
    "หลังจากกรอกเสร็จให้ดาวน์โหลดเป็น CSV แล้วนำเข้าในระบบ WTH Fitness",
  ]
    .filter(Boolean)
    .join("\n");
  sheet.getRange("A1").setNote(instructions);

  const file = DriveApp.getFileById(spreadsheet.getId());
  try {
    file.addEditor(user.email);
  } catch (error) {
    Logger.log(`Cannot add editor ${user.email}: ${error.message}`);
  }

  const rosterFolderId = getProperty("ROSTER_FOLDER_ID");
  if (rosterFolderId) {
    try {
      const folder = DriveApp.getFolderById(rosterFolderId);
      folder.addFile(file);
      const parents = file.getParents();
      while (parents.hasNext()) {
        const parent = parents.next();
        if (parent.getId() !== rosterFolderId) {
          parent.removeFile(file);
        }
      }
    } catch (error) {
      Logger.log(`Unable to move roster sheet to folder ${rosterFolderId}: ${error.message}`);
    }
  }

  return {
    spreadsheetId: spreadsheet.getId(),
    spreadsheetUrl: spreadsheet.getUrl(),
    name: spreadsheetName,
  };
}

function importStudents(user, input) {
  const { classId, students } = input;

  // ตรวจสอบข้อมูลที่จำเป็น
  if (!classId) throw new Error("กรุณาระบุรหัสชั้นเรียน");
  if (!students || !Array.isArray(students) || students.length === 0) {
    throw new Error("กรุณาระบุรายชื่อนักเรียน");
  }

  // ตรวจสอบว่าอาจารย์เป็นเจ้าของชั้นเรียนนี้หรือไม่
  const klass = listClasses().find(c => c.id === classId && c.instructor_id === user.id);
  if (!klass) throw new Error("ไม่พบชั้นเรียนหรือคุณไม่มีสิทธิ์เข้าถึง");

  // ตรวจสอบรูปแบบข้อมูลนักเรียน
  const validatedStudents = [];
  const errors = [];
  const existingUsers = listUsers();
  const existingEmails = new Set(
    existingUsers
      .map(userRecord => String(userRecord.email || "").trim().toLowerCase())
      .filter(Boolean),
  );
  const batchEmails = new Set();
  const defaultEmailDomain =
    getProperty("STUDENT_EMAIL_DOMAIN") || "student.wth.ac.th";

  students.forEach((student, index) => {
    const { studentId, firstName, lastName, email, gender, birthdate } = student;
    const rowNumber = index + 1;

    // ตรวจสอบข้อมูลที่จำเป็น
    if (!studentId || !firstName || !lastName) {
      errors.push(`แถวที่ ${rowNumber}: กรุณากรอกรหัสนักศึกษา ชื่อ และนามสกุล`);
      return;
    }

    const trimmedId = studentId.toString().trim();
    const resolvedEmail =
      (email && email.toString().trim()) || `${trimmedId}@${defaultEmailDomain}`;
    const emailKey = resolvedEmail.toLowerCase();

    if (existingEmails.has(emailKey)) {
      errors.push(`แถวที่ ${rowNumber}: พบผู้ใช้ที่ใช้อีเมล "${resolvedEmail}" อยู่ในระบบแล้ว`);
      return;
    }

    if (batchEmails.has(emailKey)) {
      errors.push(`แถวที่ ${rowNumber}: อีเมล "${resolvedEmail}" ถูกใช้งานซ้ำในไฟล์นำเข้า`);
      return;
    }

    if (validatedStudents.some(record => record.studentId === trimmedId)) {
      errors.push(`แถวที่ ${rowNumber}: รหัสนักศึกษา "${trimmedId}" ถูกระบุซ้ำในไฟล์นำเข้า`);
      return;
    }

    const tempPassword = generateTempPassword();

    validatedStudents.push({
      studentId: trimmedId,
      firstName: firstName.toString().trim(),
      lastName: lastName.toString().trim(),
      email: resolvedEmail,
      gender: (gender && gender.toString().trim()) || "ไม่ระบุ",
      birthdate: (birthdate && birthdate.toString().trim()) || "2000-01-01",
      password: tempPassword,
    });
    batchEmails.add(emailKey);
  });

  // หากมีข้อผิดพลาด ให้ส่งกลับทันที
  if (errors.length > 0) {
    return {
      success: false,
      message: "พบข้อผิดพลาดในข้อมูล",
      errors: errors,
      imported: 0,
      total: students.length
    };
  }

  // เพิ่มนักเรียนเข้าระบบ
  const now = new Date().toISOString();
  let importedCount = 0;
  const importedCredentials = [];

  validatedStudents.forEach(student => {
    try {
      const newUser = {
        id: generateId(),
        role: "student",
        full_name: `${student.firstName} ${student.lastName}`,
        email: student.email,
        password_hash: hashPassword(student.password),
        gender: student.gender,
        birthdate: student.birthdate,
        class_id: classId,
        created_at: now,
        updated_at: now,
      };

      appendRow(SHEET_NAMES.USERS, HEADERS.Users, newUser);
      importedCount++;
      importedCredentials.push({
        studentId: student.studentId,
        email: student.email,
        password: student.password,
      });
      const emailSent = sendStudentCredentialEmail(student, klass, user);
      if (!emailSent) {
        errors.push(`ส่งอีเมลแจ้งบัญชีให้ ${student.email} ไม่สำเร็จ กรุณาแจ้งรหัสผ่านด้วยตนเอง`);
      }
    } catch (error) {
      errors.push(`ไม่สามารถเพิ่มนักศึกษา "${student.firstName} ${student.lastName}" ได้: ${error.message}`);
    }
  });

  return {
    success: importedCount > 0,
    message: importedCount > 0 
      ? `นำเข้านักเรียนสำเร็จ ${importedCount} คน${errors.length > 0 ? ` (มีข้อผิดพลาด ${errors.length} รายการ)` : ""}`
      : "ไม่สามารถนำเข้านักเรียนได้",
    errors: errors,
    imported: importedCount,
    total: students.length,
    credentials: importedCredentials,
  };
}

function changePassword(user, input) {
  const currentPassword = String(input?.currentPassword || "").trim();
  const newPassword = String(input?.newPassword || "").trim();

  if (!currentPassword || !newPassword) {
    throw new Error("กรุณากรอกรหัสผ่านให้ครบถ้วน");
  }
  if (newPassword.length < 8) {
    throw new Error("รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร");
  }
  if (currentPassword === newPassword) {
    throw new Error("รหัสผ่านใหม่ต้องแตกต่างจากรหัสผ่านเดิม");
  }

  const users = listUsers();
  const record = users.find((row) => row.id === user.id);
  if (!record) {
    throw new Error("ไม่พบข้อมูลผู้ใช้");
  }

  if (!verifyPassword(currentPassword, record.password_hash)) {
    throw new Error("รหัสผ่านเดิมไม่ถูกต้อง");
  }

  const sheet = getSheet(SHEET_NAMES.USERS);
  const headers = HEADERS.Users;
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) throw new Error("ไม่พบข้อมูลผู้ใช้");

  const range = sheet.getRange(2, 1, lastRow - 1, headers.length);
  const values = range.getValues();

  for (let i = 0; i < values.length; i++) {
    if (values[i][0] === user.id) {
      values[i][4] = hashPassword(newPassword); // password_hash
      values[i][9] = new Date().toISOString(); // updated_at
      sheet.getRange(i + 2, 1, 1, headers.length).setValues([values[i]]);
      return { success: true, message: "อัปเดตรหัสผ่านเรียบร้อยแล้ว" };
    }
  }

  throw new Error("ไม่พบข้อมูลผู้ใช้");
}

function recordTest(user, input) {
  const { testType, value, weightKg, heightM, notes } = input;
  if (!testType || value === undefined) throw new Error("ข้อมูลไม่ครบถ้วน");

  const standards = listStandards();
  const age = calculateAge(user.birthdate);
  const userGender = normalizeGender(user.gender);

  let derivedValue = Number(value);
  let evaluationValue = Number(value);
  let finalNotes = notes || "";

  if (testType === "bmi") {
    if (!weightKg || !heightM) throw new Error("BMI ต้องกรอกน้ำหนักและส่วนสูง");
    const bmi = roundNumber(Number(weightKg) / Math.pow(Number(heightM), 2), 2);
    derivedValue = bmi;
    evaluationValue = bmi;
    finalNotes = composeNotes(
      finalNotes,
      `น้ำหนัก ${weightKg} กก. ส่วนสูง ${Number(heightM).toFixed(2)} ม.`,
    );
  } else if (testType === "hand_grip") {
    if (!weightKg) throw new Error("แรงบีบมือ ต้องกรอกน้ำหนักตัว");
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
    userGender,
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

function recordBodyMeasurements(user, input) {
  const phaseRaw = input?.phase;
  const phase = String(phaseRaw || "").toLowerCase();
  if (!phase || ["before", "after"].indexOf(phase) === -1) {
    throw new Error("ระบุช่วงเวลาวัดเป็น before หรือ after เท่านั้น");
  }

  const measurements = input?.measurements || {};
  if (typeof measurements !== "object") {
    throw new Error("รูปแบบข้อมูลการวัดไม่ถูกต้อง");
  }

  const sheet = getSheet(SHEET_NAMES.BODY_MEASUREMENTS);
  const headers = HEADERS.BodyMeasurements;
  ensureSheetHasHeaders(sheet, headers);
  const rows = sheet.getDataRange().getValues();
  let targetRowIndex = -1;
  let existingId = "";

  if (rows.length > 1) {
    const userIndex = headers.indexOf("user_id");
    const phaseIndex = headers.indexOf("phase");
    const idIndex = headers.indexOf("id");
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][userIndex] === user.id && rows[i][phaseIndex] === phase) {
        targetRowIndex = i + 1; // Sheet index starts at 1
        existingId = rows[i][idIndex];
        break;
      }
    }
  }

  const now = new Date().toISOString();
  const record = {
    id: existingId || generateId(),
    user_id: user.id,
    phase,
    recorded_at: now,
  };

  BODY_MEASUREMENT_FIELDS.forEach((field) => {
    if (field.sheetKey === "notes") {
      const rawNotes = measurements[field.responseKey];
      record[field.sheetKey] = rawNotes ? String(rawNotes).slice(0, 500) : "";
    } else {
      record[field.sheetKey] = normalizeBodyMeasurementNumber(
        measurements[field.responseKey],
        field.label,
      );
    }
  });

  const rowValues = headers.map((header) =>
    record[header] !== undefined && record[header] !== null ? record[header] : "",
  );

  if (targetRowIndex > -1) {
    sheet.getRange(targetRowIndex, 1, 1, headers.length).setValues([rowValues]);
  } else {
    sheet.appendRow(rowValues);
  }

  return getBodyMeasurements(user);
}

function getBodyMeasurements(user) {
  const records = listBodyMeasurementsForUser(user.id);
  const response = { before: null, after: null };

  records.forEach((record) => {
    if (record.phase === "before") {
      response.before = mapBodyMeasurementRecordToResponse(record);
    } else if (record.phase === "after") {
      response.after = mapBodyMeasurementRecordToResponse(record);
    }
  });

  return response;
}

function mapBodyMeasurementRecordToResponse(record) {
  const payload = {
    phase: record.phase,
    recordedAt: record.recorded_at || null,
  };

  BODY_MEASUREMENT_FIELDS.forEach((field) => {
    if (field.sheetKey === "notes") {
      payload[field.responseKey] = record[field.sheetKey] || "";
    } else {
      const raw = record[field.sheetKey];
      payload[field.responseKey] =
        raw === "" || raw === null || raw === undefined ? null : Number(raw);
    }
  });

  return payload;
}

function normalizeBodyMeasurementNumber(value, label) {
  if (value === undefined || value === null || value === "") {
    return "";
  }

  const numeric = Number(value);
  if (Number.isNaN(numeric) || !Number.isFinite(numeric)) {
    throw new Error(`กรุณากรอกค่า ${label} เป็นตัวเลขที่ถูกต้อง`);
  }

  return roundNumber(numeric, 2);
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
        new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime(),
    );
  });
  return {
    results,
    historyByTest: grouped,
    standards: listStandards(),
  };
}

function getInstructorDashboard(user, classId) {
  const classes = listClasses().filter((k) => k.instructor_id === user.id);
  const students = listUsers().filter((u) => u.role === "student");
  const results = listAllTestResults();

  const tests = ["bmi", "sit_and_reach", "hand_grip", "chair_stand", "step_up"];

  const classSummaries = classes.map((klass) => {
    const classStudents = students.filter((s) => s.class_id === klass.id);
    const latestAverages = {};
    tests.forEach((test) => {
      const values = classStudents
        .map((s) => latestResultForStudent(results, s.id, test))
        .filter((r) => r)
        .map((r) => Number(r.derived_value || r.value));
      if (values.length) {
        latestAverages[test] =
          Math.round((values.reduce((sum, v) => sum + v, 0) / values.length) * 100) /
          100;
      }
    });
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
      tests.forEach((test) => {
        const latest = latestResultForStudent(results, student.id, test);
        if (latest) perTest[test] = latest;
      });
      return {
        ...sanitizeUser(student),
        className: classes.find((k) => k.id === classId)?.class_name || "",
        latestResults: perTest,
      };
    });
  }

  return { classes: classSummaries, roster };
}

function getClassStudents(user, classId) {
  if (!classId) {
    throw new Error("Class ID is required");
  }

  // ตรวจสอบว่าครูเป็นเจ้าของชั้นเรียนนี้
  const classes = listClasses().filter((k) => k.instructor_id === user.id);
  const targetClass = classes.find((k) => k.id === classId);
  if (!targetClass) {
    throw new Error("Class not found or unauthorized");
  }

  const allStudents = listUsers().filter((u) => u.role === "student");
  const classStudents = allStudents.filter((s) => s.class_id === classId);
  const allResults = listAllTestResults();

  const tests = ["bmi", "sit_and_reach", "hand_grip", "chair_stand", "step_up"];
  
  const students = classStudents.map((student) => {
    // ดึงผลการทดสอบล่าสุดของแต่ละการทดสอบ
    const testResults = {};
    let totalScore = 0;
    let testCount = 0;
    let lastTestDate = null;

    tests.forEach((test) => {
      const latest = latestResultForStudent(allResults, student.id, test);
      if (latest) {
        const value = Number(latest.derived_value || latest.value);
        testResults[test] = value;
        
        // คำนวณคะแนนจากเกณฑ์ (ตัวอย่าง)
        let score = 0;
        if (test === "bmi") {
          // BMI scoring: 18.5-24.9 = 100, นอกช่วงลดคะแนน
          if (value >= 18.5 && value <= 24.9) score = 100;
          else if (value >= 17 && value < 18.5) score = 80;
          else if (value > 24.9 && value <= 29.9) score = 70;
          else score = 50;
        } else {
          // ตัวอย่างการให้คะแนนการทดสอบอื่นๆ
          score = Math.min(100, Math.max(0, value * 10)); // ปรับตามเกณฑ์จริง
        }
        
        totalScore += score;
        testCount++;
        
        // อัปเดตวันที่ทดสอบล่าสุด
        const testDate = new Date(latest.recorded_at); // ← ใช้ recorded_at ให้ตรงกับ schema
        if (!lastTestDate || testDate > lastTestDate) {
          lastTestDate = testDate;
        }
      }
    });

    // คำนวณคะแนนรวมและระดับผลงาน
    const overallScore = testCount > 0 ? Math.round(totalScore / testCount) : 0;
    let performanceLevel = 'needs_improvement';
    if (overallScore >= 90) performanceLevel = 'excellent';
    else if (overallScore >= 80) performanceLevel = 'good';
    else if (overallScore >= 70) performanceLevel = 'average';

    // คำนวณค่าองค์ประกอบร่างกาย (ตัวอย่าง)
    const bodyFat = testResults.bmi ? (testResults.bmi - 18.5) * 2 + 15 : 0; // สูตรประมาณ
    const muscleMass = student.gender === 'male' ? 45 - (bodyFat * 0.5) : 35 - (bodyFat * 0.4); // สูตรประมาณ

    return {
      id: student.id,
      fullName: student.full_name,
      email: student.email,
      age: calculateAge(student.birthdate),
      gender: student.gender,
      latestBMI: testResults.bmi || null,
      testResults: testCount > 0 ? {
        bmi: testResults.bmi || 0,
        bodyFat: Math.max(5, Math.min(50, bodyFat)), // ขอบเขต 5-50%
        muscleMass: Math.max(20, Math.min(70, muscleMass)), // ขอบเขต 20-70kg
        overallScore,
        lastTestDate: lastTestDate ? lastTestDate.toISOString().split('T')[0] : null
      } : null,
      performanceLevel
    };
  });

  return { students };
}

// ฟังก์ชันช่วยคำนวณอายุจากวันเกิด
function calculateAge(birthdate) {
  if (!birthdate) return 0;
  const birth = new Date(birthdate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

function listStandards() {
  const sheet = getSheet(SHEET_NAMES.STANDARDS);
  const rows = readRows(sheet, HEADERS.Standards);
  return rows.map((row) => ({
    id: row.id,
    testType: row.test_type,
    gender: normalizeGender(row.gender),
    ageMin: Number(row.age_min),
    ageMax: Number(row.age_max),
    category: row.category,
    minValue: row.min_value === "" ? null : Number(row.min_value),
    maxValue: row.max_value === "" ? null : Number(row.max_value),
    comparison: row.comparison || "range",
  }));
}

function createStandard(user, standardData) {
  if (user.role !== "instructor") {
    throw new Error("Only instructors can create standards");
  }

  const newStandard = {
    id: generateId(),
    test_type: standardData.testType,
    gender: standardData.gender,
    age_min: standardData.ageMin || 0,
    age_max: standardData.ageMax || 999,
    category: standardData.category,
    min_value: standardData.minValue,
    max_value: standardData.maxValue,
    comparison: standardData.comparison || "range",
  };

  // fix: ส่ง sheetName แทน sheet object
  appendRow(SHEET_NAMES.STANDARDS, HEADERS.Standards, newStandard);
  return { id: newStandard.id, success: true };
}

function updateStandard(user, standardData) {
  if (user.role !== "instructor") {
    throw new Error("Only instructors can update standards");
  }

  const sheet = getSheet(SHEET_NAMES.STANDARDS);
  const headers = HEADERS.Standards;
  const rows = sheet.getDataRange().getValues();
  
  // หา row ที่ต้องอัปเดต
  let targetRowIndex = -1;
  for (let i = 1; i < rows.length; i++) { // เริ่มจาก 1 เพื่อข้าม header
    if (rows[i][headers.indexOf("id")] === standardData.id) {
      targetRowIndex = i + 1; // +1 เพราะ Google Sheets index เริ่มจาก 1
      break;
    }
  }

  if (targetRowIndex === -1) {
    throw new Error("Standard not found");
  }

  // อัปเดตข้อมูล
  const updatedData = {
    id: standardData.id,
    test_type: standardData.testType,
    gender: standardData.gender,
    age_min: standardData.ageMin || 0,
    age_max: standardData.ageMax || 999,
    category: standardData.category,
    min_value: standardData.minValue,
    max_value: standardData.maxValue,
    comparison: standardData.comparison || "range",
  };

  headers.forEach((header, index) => {
    if (updatedData[header] !== undefined) {
      sheet.getRange(targetRowIndex, index + 1).setValue(updatedData[header]);
    }
  });

  return { success: true };
}

function deleteStandard(user, standardId) {
  if (user.role !== "instructor") {
    throw new Error("Only instructors can delete standards");
  }

  if (!standardId) {
    throw new Error("Standard ID is required");
  }

  const sheet = getSheet(SHEET_NAMES.STANDARDS);
  const headers = HEADERS.Standards;
  const rows = sheet.getDataRange().getValues();
  
  // หา row ที่ต้องลบ
  let targetRowIndex = -1;
  for (let i = 1; i < rows.length; i++) { // เริ่มจาก 1 เพื่อข้าม header
    if (rows[i][headers.indexOf("id")] === standardId) {
      targetRowIndex = i + 1; // +1 เพราะ Google Sheets index เริ่มจาก 1
      break;
    }
  }

  if (targetRowIndex === -1) {
    throw new Error("Standard not found");
  }

  // ลบ row
  sheet.deleteRow(targetRowIndex);
  return { success: true };
}

function latestResultForStudent(results, userId, testType) {
  return results
    .filter((r) => r.user_id === userId && r.test_type === testType)
    .sort(
      (a, b) =>
        new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime(),
    )[0];
}

function sanitizeUser(user) {
  return {
    id: user.id,
    role: user.role,
    fullName: user.full_name,
    email: user.email,
    gender: normalizeGender(user.gender),
    birthdate: user.birthdate,
    classId: user.class_id,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
}

function updateUserClass(userId, classId) {
  const sheet = getSheet(SHEET_NAMES.USERS);
  const headers = HEADERS.Users;
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) throw new Error("ไม่พบผู้ใช้ที่ต้องการอัปเดต");

  const range = sheet.getRange(2, 1, lastRow - 1, headers.length);
  const values = range.getValues();

  for (let i = 0; i < values.length; i++) {
    if (values[i][0] === userId) {
      values[i][7] = classId; // class_id
      values[i][9] = new Date().toISOString(); // updated_at
      sheet.getRange(i + 2, 1, 1, headers.length).setValues([values[i]]);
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
        new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime(),
    );
}
function listAllBodyMeasurements() {
  try {
    const sheet = getSheet(SHEET_NAMES.BODY_MEASUREMENTS);
    ensureSheetHasHeaders(sheet, HEADERS.BodyMeasurements);
    return readRows(sheet, HEADERS.BodyMeasurements);
  } catch (error) {
    Logger.log(`BodyMeasurements sheet unavailable: ${error.message}`);
    return [];
  }
}
function listBodyMeasurementsForUser(userId) {
  return listAllBodyMeasurements().filter((row) => row.user_id === userId);
}
function findUserById(userId) {
  return listUsers().find((row) => row.id === userId);
}
function findClassByCode(classCode) {
  const normalized = String(classCode).trim().toUpperCase();
  return listClasses().find((k) => String(k.class_code).toUpperCase() === normalized);
}

function appendRow(sheetName, headers, rowObject) {
  const sheet = getSheet(sheetName);
  ensureSheetHasHeaders(sheet, headers);
  const row = headers.map((h) => (rowObject[h] !== undefined ? rowObject[h] : ""));
  sheet.appendRow(row);
}

function readRows(sheet, headers) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const range = sheet.getRange(2, 1, lastRow - 1, headers.length);
  const values = range.getValues();
  return values.map((row) => {
    const record = {};
    headers.forEach((header, i) => {
      record[header] = row[i];
    });
    return record;
  });
}

function ensureSheetHasHeaders(sheet, headers) {
  if (!sheet) return;
  const lastRow = sheet.getLastRow();
  if (lastRow === 0) {
    sheet.appendRow(headers);
    return;
  }
  const firstRow = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  const isHeader = headers.every((header, index) => firstRow[index] === header);
  const hasData = firstRow.some((cell) => String(cell || "").trim() !== "");
  if (!isHeader) {
    if (!hasData) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    } else {
      sheet.insertRowBefore(1);
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }
  }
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
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function findStandardMatch(standards, testType, gender, age, value) {
  const g = normalizeGender(gender);
  const candidates = standards.filter(
    (row) =>
      row.testType === testType &&
      normalizeGender(row.gender) === g &&
      age >= row.ageMin &&
      age <= row.ageMax,
  );
  for (let i = 0; i < candidates.length; i++) {
    const row = candidates[i];
    if (row.comparison === "threshold") {
      if (row.minValue !== null && row.maxValue === null && value >= row.minValue) return row;
      if (row.maxValue !== null && row.minValue === null && value <= row.maxValue) return row;
    } else {
      const min = row.minValue !== null ? row.minValue : -Infinity;
      const max = row.maxValue !== null ? row.maxValue : Infinity;
      if (value >= min && value <= max) return row;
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
        entry.gender, // already normalized 'male'|'female'
        entry.ageMin,
        entry.ageMax,
        band.category,
        band.min == null ? "" : band.min,
        band.max == null ? "" : band.max,
        band.min != null && band.max != null ? "range" : "threshold",
      ]);
    });
  });

  if (rows.length) {
    sheet.getRange(2, 1, rows.length, HEADERS.Standards.length).setValues(rows);
  }
}

/**
 * Standards dataset (cleaned; gender normalized to 'male'/'female')
 * Values inclusive; null min/max means unbounded one-side threshold.
 */
const STANDARD_DATA = [
  // ===================== BMI – Female =====================
  createBands("bmi", "female", 19, 24, [
    { category: "อ้วน", min: 28.64, max: null },
    { category: "ท้วม", min: 23.9, max: 28.63 },
    { category: "สมส่วน", min: 19.16, max: 23.89 },
    { category: "ผอม", min: 13.6, max: 19.15 },
    { category: "ผอมมาก", min: null, max: 13.59 },
  ]),
  createBands("bmi", "female", 25, 29, [
    { category: "อ้วน", min: 31.92, max: null },
    { category: "ท้วม", min: 26.54, max: 31.91 },
    { category: "สมส่วน", min: 21.2, max: 26.53 },
    { category: "ผอม", min: 13.68, max: 21.19 },
    { category: "ผอมมาก", min: null, max: 13.67 },
  ]),
  createBands("bmi", "female", 30, 34, [
    { category: "อ้วน", min: 32.19, max: null },
    { category: "ท้วม", min: 26.64, max: 32.18 },
    { category: "สมส่วน", min: 21.09, max: 26.63 },
    { category: "ผอม", min: 13.72, max: 21.08 },
    { category: "ผอมมาก", min: null, max: 13.71 },
  ]),
  createBands("bmi", "female", 35, 39, [
    { category: "อ้วน", min: 32.85, max: null },
    { category: "ท้วม", min: 26.85, max: 32.84 },
    { category: "สมส่วน", min: 20.82, max: 26.84 },
    { category: "ผอม", min: 14.23, max: 20.81 },
    { category: "ผอมมาก", min: null, max: 14.22 },
  ]),
  createBands("bmi", "female", 40, 44, [
    { category: "อ้วน", min: 31.94, max: null },
    { category: "ท้วม", min: 26.6, max: 31.93 },
    { category: "สมส่วน", min: 21.31, max: 26.59 },
    { category: "ผอม", min: 14.37, max: 21.3 },
    { category: "ผอมมาก", min: null, max: 14.36 },
  ]),
  createBands("bmi", "female", 45, 49, [
    { category: "อ้วน", min: 31.65, max: null },
    { category: "ท้วม", min: 26.2, max: 31.64 },
    { category: "สมส่วน", min: 20.41, max: 26.19 },
    { category: "ผอม", min: 14.52, max: 20.4 },
    { category: "ผอมมาก", min: null, max: 14.51 },
  ]),
  createBands("bmi", "female", 50, 54, [
    { category: "อ้วน", min: 31.49, max: null },
    { category: "ท้วม", min: 26.96, max: 31.48 },
    { category: "สมส่วน", min: 22.52, max: 26.95 },
    { category: "ผอม", min: 14.89, max: 22.51 },
    { category: "ผอมมาก", min: null, max: 14.88 },
  ]),
  createBands("bmi", "female", 55, 59, [
    { category: "อ้วน", min: 31.23, max: null },
    { category: "ท้วม", min: 26.81, max: 31.22 },
    { category: "สมส่วน", min: 21.84, max: 26.8 },
    { category: "ผอม", min: 14.99, max: 21.83 },
    { category: "ผอมมาก", min: null, max: 14.98 },
  ]),

  // ===================== BMI – Male =====================
  createBands("bmi", "male", 19, 24, [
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

  // ===================== Sit and Reach – Female =====================
  createBands("sit_and_reach", "female", 19, 24, [
    { category: "ดีมาก", min: 27, max: null },
    { category: "ดี", min: 20, max: 26 },
    { category: "ปานกลาง", min: 13, max: 19 },
    { category: "ต่ำ", min: 5, max: 12 },
    { category: "ต่ำมาก", min: null, max: 4 },
  ]),
  createBands("sit_and_reach", "female", 25, 29, [
    { category: "ดีมาก", min: 26, max: null },
    { category: "ดี", min: 19, max: 25 },
    { category: "ปานกลาง", min: 12, max: 18 },
    { category: "ต่ำ", min: 4, max: 11 },
    { category: "ต่ำมาก", min: null, max: 3 },
  ]),
  createBands("sit_and_reach", "female", 30, 34, [
    { category: "ดีมาก", min: 23, max: null },
    { category: "ดี", min: 17, max: 22 },
    { category: "ปานกลาง", min: 10, max: 16 },
    { category: "ต่ำ", min: 3, max: 9 },
    { category: "ต่ำมาก", min: null, max: 2 },
  ]),
  createBands("sit_and_reach", "female", 35, 39, [
    { category: "ดีมาก", min: 22, max: null },
    { category: "ดี", min: 15, max: 21 },
    { category: "ปานกลาง", min: 8, max: 14 },
    { category: "ต่ำ", min: 1, max: 7 },
    { category: "ต่ำมาก", min: null, max: 0 },
  ]),
  createBands("sit_and_reach", "female", 40, 44, [
    { category: "ดีมาก", min: 21, max: null },
    { category: "ดี", min: 14, max: 20 },
    { category: "ปานกลาง", min: 6, max: 13 },
    { category: "ต่ำ", min: -1, max: 5 },
    { category: "ต่ำมาก", min: null, max: -2 },
  ]),
  createBands("sit_and_reach", "female", 45, 49, [
    { category: "ดีมาก", min: 20, max: null },
    { category: "ดี", min: 13, max: 19 },
    { category: "ปานกลาง", min: 6, max: 12 },
    { category: "ต่ำ", min: -1, max: 5 },
    { category: "ต่ำมาก", min: null, max: -2 },
  ]),
  createBands("sit_and_reach", "female", 50, 54, [
    { category: "ดีมาก", min: 18, max: null },
    { category: "ดี", min: 11, max: 17 },
    { category: "ปานกลาง", min: 4, max: 10 },
    { category: "ต่ำ", min: -2, max: 3 },
    { category: "ต่ำมาก", min: null, max: -3 },
  ]),
  createBands("sit_and_reach", "female", 55, 59, [
    { category: "ดีมาก", min: 18, max: null },
    { category: "ดี", min: 11, max: 17 },
    { category: "ปานกลาง", min: 4, max: 10 },
    { category: "ต่ำ", min: -3, max: 3 },
    { category: "ต่ำมาก", min: null, max: -4 },
  ]),

  // ===================== Sit and Reach – Male =====================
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

  // ===================== Hand Grip Strength – Male =====================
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

  // ===================== Hand Grip Strength – Female =====================
  createBands("hand_grip", "female", 19, 24, [
    { category: "ดีมาก", min: 0.64, max: null },
    { category: "ดี", min: 0.56, max: 0.63 },
    { category: "ปานกลาง", min: 0.49, max: 0.55 },
    { category: "ต่ำ", min: 0.41, max: 0.48 },
    { category: "ต่ำมาก", min: null, max: 0.4 },
  ]),
  createBands("hand_grip", "female", 25, 29, [
    { category: "ดีมาก", min: 0.68, max: null },
    { category: "ดี", min: 0.59, max: 0.67 },
    { category: "ปานกลาง", min: 0.5, max: 0.58 },
    { category: "ต่ำ", min: 0.41, max: 0.49 },
    { category: "ต่ำมาก", min: null, max: 0.4 },
  ]),
  createBands("hand_grip", "female", 30, 34, [
    { category: "ดีมาก", min: 0.69, max: null },
    { category: "ดี", min: 0.63, max: 0.68 },
    { category: "ปานกลาง", min: 0.53, max: 0.62 },
    { category: "ต่ำ", min: 0.43, max: 0.52 },
    { category: "ต่ำมาก", min: null, max: 0.42 },
  ]),
  createBands("hand_grip", "female", 35, 39, [
    { category: "ดีมาก", min: 0.63, max: null },
    { category: "ดี", min: 0.55, max: 0.62 },
    { category: "ปานกลาง", min: 0.46, max: 0.54 },
    { category: "ต่ำ", min: 0.38, max: 0.45 },
    { category: "ต่ำมาก", min: null, max: 0.37 },
  ]),
  createBands("hand_grip", "female", 40, 44, [
    { category: "ดีมาก", min: 0.62, max: null },
    { category: "ดี", min: 0.54, max: 0.61 },
    { category: "ปานกลาง", min: 0.45, max: 0.53 },
    { category: "ต่ำ", min: 0.37, max: 0.44 },
    { category: "ต่ำมาก", min: null, max: 0.36 },
  ]),
  createBands("hand_grip", "female", 45, 49, [
    { category: "ดีมาก", min: 0.61, max: null },
    { category: "ดี", min: 0.53, max: 0.6 },
    { category: "ปานกลาง", min: 0.44, max: 0.52 },
    { category: "ต่ำ", min: 0.36, max: 0.43 },
    { category: "ต่ำมาก", min: null, max: 0.35 },
  ]),
  createBands("hand_grip", "female", 50, 54, [
    { category: "ดีมาก", min: 0.54, max: null },
    { category: "ดี", min: 0.47, max: 0.53 },
    { category: "ปานกลาง", min: 0.4, max: 0.46 },
    { category: "ต่ำ", min: 0.33, max: 0.39 },
    { category: "ต่ำมาก", min: null, max: 0.32 },
  ]),
  createBands("hand_grip", "female", 55, 59, [
    { category: "ดีมาก", min: 0.52, max: null },
    { category: "ดี", min: 0.46, max: 0.51 },
    { category: "ปานกลาง", min: 0.39, max: 0.45 },
    { category: "ต่ำ", min: 0.31, max: 0.38 },
    { category: "ต่ำมาก", min: null, max: 0.3 },
  ]),

  // ===================== Chair Stand – Male =====================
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

  // ===================== Chair Stand – Female =====================
  createBands("chair_stand", "female", 19, 24, [
    { category: "ดีมาก", min: 49, max: null },
    { category: "ดี", min: 41, max: 48 },
    { category: "ปานกลาง", min: 33, max: 40 },
    { category: "ต่ำ", min: 25, max: 32 },
    { category: "ต่ำมาก", min: null, max: 24 },
  ]),
  createBands("chair_stand", "female", 25, 29, [
    { category: "ดีมาก", min: 46, max: null },
    { category: "ดี", min: 39, max: 45 },
    { category: "ปานกลาง", min: 31, max: 38 },
    { category: "ต่ำ", min: 24, max: 30 },
    { category: "ต่ำมาก", min: null, max: 23 },
  ]),
  createBands("chair_stand", "female", 30, 34, [
    { category: "ดีมาก", min: 45, max: null },
    { category: "ดี", min: 38, max: 44 },
    { category: "ปานกลาง", min: 30, max: 37 },
    { category: "ต่ำ", min: 23, max: 29 },
    { category: "ต่ำมาก", min: null, max: 22 },
  ]),
  createBands("chair_stand", "female", 35, 39, [
    { category: "ดีมาก", min: 43, max: null },
    { category: "ดี", min: 36, max: 42 },
    { category: "ปานกลาง", min: 29, max: 35 },
    { category: "ต่ำ", min: 22, max: 28 },
    { category: "ต่ำมาก", min: null, max: 21 },
  ]),
  createBands("chair_stand", "female", 40, 44, [
    { category: "ดีมาก", min: 41, max: null },
    { category: "ดี", min: 34, max: 40 },
    { category: "ปานกลาง", min: 27, max: 33 },
    { category: "ต่ำ", min: 21, max: 26 },
    { category: "ต่ำมาก", min: null, max: 20 },
  ]),
  createBands("chair_stand", "female", 45, 49, [
    { category: "ดีมาก", min: 36, max: null },
    { category: "ดี", min: 29, max: 35 },
    { category: "ปานกลาง", min: 23, max: 28 },
    { category: "ต่ำ", min: 17, max: 22 },
    { category: "ต่ำมาก", min: null, max: 16 },
  ]),
  createBands("chair_stand", "female", 50, 54, [
    { category: "ดีมาก", min: 31, max: null },
    { category: "ดี", min: 25, max: 30 },
    { category: "ปานกลาง", min: 19, max: 24 },
    { category: "ต่ำ", min: 13, max: 18 },
    { category: "ต่ำมาก", min: null, max: 12 },
  ]),
  createBands("chair_stand", "female", 55, 59, [
    { category: "ดีมาก", min: 30, max: null },
    { category: "ดี", min: 24, max: 29 },
    { category: "ปานกลาง", min: 18, max: 23 },
    { category: "ต่ำ", min: 12, max: 17 },
    { category: "ต่ำมาก", min: null, max: 11 },
  ]),

  // ===================== Step Up and Down – Male =====================
  createBands("step_up", "male", 19, 24, [
    { category: "ดีมาก", min: 187, max: null },
    { category: "ดี", min: 164, max: 186 },
    { category: "ปานกลาง", min: 141, max: 163 },
    { category: "ต่ำ", min: 118, max: 140 },
    { category: "ต่ำมาก", min: null, max: 117 },
  ]),
  createBands("step_up", "male", 25, 29, [
    { category: "ดีมาก", min: 184, max: null },
    { category: "ดี", min: 161, max: 183 },
    { category: "ปานกลาง", min: 138, max: 160 },
    { category: "ต่ำ", min: 114, max: 137 },
    { category: "ต่ำมาก", min: null, max: 113 },
  ]),
  createBands("step_up", "male", 30, 34, [
    { category: "ดีมาก", min: 181, max: null },
    { category: "ดี", min: 158, max: 180 },
    { category: "ปานกลาง", min: 134, max: 157 },
    { category: "ต่ำ", min: 111, max: 133 },
    { category: "ต่ำมาก", min: null, max: 110 },
  ]),
  createBands("step_up", "male", 35, 39, [
    { category: "ดีมาก", min: 179, max: null },
    { category: "ดี", min: 155, max: 178 },
    { category: "ปานกลาง", min: 132, max: 154 },
    { category: "ต่ำ", min: 108, max: 131 },
    { category: "ต่ำมาก", min: null, max: 107 },
  ]),
  createBands("step_up", "male", 40, 44, [
    { category: "ดีมาก", min: 179, max: null },
    { category: "ดี", min: 153, max: 178 },
    { category: "ปานกลาง", min: 128, max: 152 },
    { category: "ต่ำ", min: 102, max: 127 },
    { category: "ต่ำมาก", min: null, max: 101 },
  ]),
  createBands("step_up", "male", 45, 49, [
    { category: "ดีมาก", min: 177, max: null },
    { category: "ดี", min: 152, max: 176 },
    { category: "ปานกลาง", min: 127, max: 151 },
    { category: "ต่ำ", min: 101, max: 126 },
    { category: "ต่ำมาก", min: null, max: 100 },
  ]),
  createBands("step_up", "male", 50, 54, [
    { category: "ดีมาก", min: 175, max: null },
    { category: "ดี", min: 150, max: 174 },
    { category: "ปานกลาง", min: 125, max: 149 },
    { category: "ต่ำ", min: 100, max: 124 },
    { category: "ต่ำมาก", min: null, max: 99 },
  ]),
  createBands("step_up", "male", 55, 59, [
    { category: "ดีมาก", min: 174, max: null },
    { category: "ดี", min: 149, max: 173 },
    { category: "ปานกลาง", min: 123, max: 148 },
    { category: "ต่ำ", min: 97, max: 122 },
    { category: "ต่ำมาก", min: null, max: 96 },
  ]),

  // ===================== Step Up and Down – Female =====================
  createBands("step_up", "female", 19, 24, [
    { category: "ดีมาก", min: 178, max: null },
    { category: "ดี", min: 155, max: 177 },
    { category: "ปานกลาง", min: 133, max: 154 },
    { category: "ต่ำ", min: 110, max: 132 },
    { category: "ต่ำมาก", min: null, max: 109 },
  ]),
  createBands("step_up", "female", 25, 29, [
    { category: "ดีมาก", min: 177, max: null },
    { category: "ดี", min: 153, max: 176 },
    { category: "ปานกลาง", min: 129, max: 152 },
    { category: "ต่ำ", min: 105, max: 128 },
    { category: "ต่ำมาก", min: null, max: 104 },
  ]),
  createBands("step_up", "female", 30, 34, [
    { category: "ดีมาก", min: 176, max: null },
    { category: "ดี", min: 150, max: 175 },
    { category: "ปานกลาง", min: 124, max: 149 },
    { category: "ต่ำ", min: 98, max: 123 },
    { category: "ต่ำมาก", min: null, max: 97 },
  ]),
  createBands("step_up", "female", 35, 39, [
    { category: "ดีมาก", min: 173, max: null },
    { category: "ดี", min: 148, max: 172 },
    { category: "ปานกลาง", min: 123, max: 147 },
    { category: "ต่ำ", min: 98, max: 122 },
    { category: "ต่ำมาก", min: null, max: 97 },
  ]),
  createBands("step_up", "female", 40, 44, [
    { category: "ดีมาก", min: 171, max: null },
    { category: "ดี", min: 147, max: 170 },
    { category: "ปานกลาง", min: 122, max: 146 },
    { category: "ต่ำ", min: 97, max: 121 },
    { category: "ต่ำมาก", min: null, max: 96 },
  ]),
  createBands("step_up", "female", 45, 49, [
    { category: "ดีมาก", min: 171, max: null },
    { category: "ดี", min: 145, max: 170 },
    { category: "ปานกลาง", min: 119, max: 144 },
    { category: "ต่ำ", min: 94, max: 118 },
    { category: "ต่ำมาก", min: null, max: 93 },
  ]),
  createBands("step_up", "female", 50, 54, [
    { category: "ดีมาก", min: 170, max: null },
    { category: "ดี", min: 143, max: 169 },
    { category: "ปานกลาง", min: 115, max: 142 },
    { category: "ต่ำ", min: 88, max: 114 },
    { category: "ต่ำมาก", min: null, max: 87 },
  ]),
  createBands("step_up", "female", 55, 59, [
    { category: "ดีมาก", min: 164, max: null },
    { category: "ดี", min: 138, max: 163 },
    { category: "ปานกลาง", min: 111, max: 137 },
    { category: "ต่ำ", min: 84, max: 110 },
    { category: "ต่ำมาก", min: null, max: 83 },
  ]),
];

function createBands(testType, gender, ageMin, ageMax, bands) {
  return { testType, gender, ageMin, ageMax, bands };
}

// ===============================================================
// --- ✅ สร้างข้อมูลตัวอย่าง (Sample Data) ---
// ===============================================================
function populateWithSampleData() {
  Logger.log("Starting to populate with sample data...");

  try {
    // --- 1. หา Instructor (Admin) ที่สร้างไว้แล้ว ---
    const users = listUsers();
    const instructor = users.find(u => u.email === "admin@wth.ac.th");
    if (!instructor) {
      Logger.log("Admin user not found. Please run createDefaultAdmin() first.");
      return;
    }
    Logger.log(`Found instructor: ${instructor.full_name}`);

    // --- 2. สร้างชั้นเรียนตัวอย่าง ---
    const existingClasses = listClasses();
    let sampleClass = existingClasses.find(c => c.instructor_id === instructor.id);

    if (!sampleClass) {
        const now = new Date().toISOString();
        sampleClass = {
          id: generateId(),
          instructor_id: instructor.id,
          class_name: "พลศึกษา ม.6/1 (ตัวอย่าง)",
          class_code: generateClassCode(),
          created_at: now,
        };
        appendRow(SHEET_NAMES.CLASSES, HEADERS.Classes, sampleClass);
        Logger.log(`Created sample class: ${sampleClass.class_name} with code ${sampleClass.class_code}`);
    } else {
        Logger.log(`Sample class "${sampleClass.class_name}" already exists.`);
    }


    // --- 3. สร้างนักเรียนตัวอย่าง 5 คน ---
    const sampleStudents = [
      { fullName: "สมชาย ใจดี", gender: "ชาย", birthdate: "2007-05-10" },
      { fullName: "สมหญิง เก่งมาก", gender: "หญิง", birthdate: "2007-08-22" },
      { fullName: "มานะ บากบั่น", gender: "ชาย", birthdate: "2007-03-15" },
      { fullName: "ปิติ ยินดี", gender: "ชาย", birthdate: "2008-01-30" },
      { fullName: "ชูใจ ใฝ่เรียน", gender: "หญิง", birthdate: "2007-11-05" },
    ];

    const standards = listStandards();
    let createdStudentCount = 0;

    for (const studentData of sampleStudents) {
      const studentEmail = `${studentData.fullName.split(' ')[0].toLowerCase()}@wth-student.com`;
      // เช็คว่านักเรียนคนนี้ถูกสร้างไปแล้วหรือยัง
      if (users.find(u => u.email === studentEmail)) {
        Logger.log(`Student ${studentEmail} already exists. Skipping.`);
        continue;
      }
      
      const now = new Date().toISOString();
      const student = {
        id: generateId(),
        role: "student",
        full_name: studentData.fullName,
        email: studentEmail,
        password_hash: hashPassword("123456"), // รหัสผ่านเริ่มต้น
        gender: studentData.gender,
        birthdate: studentData.birthdate,
        class_id: sampleClass.id,
        created_at: now,
        updated_at: now,
      };
      appendRow(SHEET_NAMES.USERS, HEADERS.Users, student);
      Logger.log(`Created student: ${student.full_name}`);
      createdStudentCount++;

      // --- 4. สร้างผลการทดสอบตัวอย่างสำหรับนักเรียนแต่ละคน ---
      const age = calculateAge(student.birthdate);
      const gender = normalizeGender(student.gender);
      
      // BMI
      const heightM = (gender === 'male' ? 1.75 : 1.62) + (Math.random() * 0.1 - 0.05);
      const weightKg = (gender === 'male' ? 65 : 55) + (Math.random() * 10 - 5);
      const bmi = roundNumber(weightKg / (heightM * heightM), 2);
      const bmiEval = findStandardMatch(standards, 'bmi', gender, age, bmi)?.category || "ไม่มีเกณฑ์";
      appendRow(SHEET_NAMES.TEST_RESULTS, HEADERS.TestResults, {
          id: generateId(), user_id: student.id, test_type: 'bmi', recorded_at: now, 
          value: weightKg, derived_value: bmi, evaluation: bmiEval, notes: `สูง ${heightM.toFixed(2)} ม.`
      });

      // Sit and Reach
      const sitReachVal = 15 + Math.floor(Math.random() * 10);
      const sitReachEval = findStandardMatch(standards, 'sit_and_reach', gender, age, sitReachVal)?.category || "ไม่มีเกณฑ์";
      appendRow(SHEET_NAMES.TEST_RESULTS, HEADERS.TestResults, {
          id: generateId(), user_id: student.id, test_type: 'sit_and_reach', recorded_at: now, 
          value: sitReachVal, derived_value: sitReachVal, evaluation: sitReachEval, notes: ""
      });

      // Hand Grip
      const handGripVal = (gender === 'male' ? 45 : 28) + (Math.random() * 10 - 5);
      const handGripRatio = roundNumber(handGripVal / weightKg, 2);
      const handGripEval = findStandardMatch(standards, 'hand_grip', gender, age, handGripRatio)?.category || "ไม่มีเกณฑ์";
      appendRow(SHEET_NAMES.TEST_RESULTS, HEADERS.TestResults, {
          id: generateId(), user_id: student.id, test_type: 'hand_grip', recorded_at: now,
          value: handGripVal, derived_value: handGripRatio, evaluation: handGripEval, notes: `น้ำหนัก ${weightKg} กก.`
      });
    }
     Logger.log(`Sample data population completed. Created ${createdStudentCount} new students and their test results.`);

  } catch (error) {
    Logger.log(`Error during sample data population: ${error.message}`);
  }
}

// ===============================================================
// --- ✅ ฟังก์ชันหลักสำหรับ Setup ระบบทั้งหมด (รันตัวนี้ตัวเดียว) ---
// ===============================================================
function runInitialSetup() {
  Logger.log("--- Starting Initial Application Setup ---");
  
  // 1. สร้างหัวตารางในทุกชีต
  Logger.log("Step 1: Initializing sheet headers...");
  initializeSheetHeaders();
  
  // 2. สร้างผู้ใช้ Admin เริ่มต้น
  Logger.log("Step 2: Creating default admin user...");
  createDefaultAdmin();
  
  // 3. ใส่ข้อมูลเกณฑ์มาตรฐานทั้งหมด
  Logger.log("Step 3: Initializing standards data...");
  initializeStandards();

  // 4. สร้างข้อมูลตัวอย่าง (ชั้นเรียน, นักเรียน, ผลทดสอบ)
  Logger.log("Step 4: Populating with sample data...");
  populateWithSampleData();
  
  Logger.log("--- Initial Application Setup Completed Successfully! ---");
  SpreadsheetApp.getUi().alert("การติดตั้งระบบเสร็จสมบูรณ์!");
}
