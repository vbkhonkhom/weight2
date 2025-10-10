# 🏃‍♀️ WTH Fitness App

ระบบประเมินสมรรถภาพทางกายสำหรับครูผู้สอนและนักเรียน ที่เชื่อมต่อกับ Google Sheets ผ่าน Google Apps Script

![WTH Fitness App](https://img.shields.io/badge/Version-1.0.0-blue) ![Next.js](https://img.shields.io/badge/Next.js-15-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)

**ของขวัญสำหรับครูพลศึกษาและนักเรียน**: ระบบเว็บแอปที่ช่วยจัดการชั้นเรียน บันทึกผลการทดสอบสมรรถภาพทางกาย และประเมินผลเทียบเกณฑ์กรมพลศึกษาสำหรับวัย 19 – 59 ปี โดยใช้ **Google Sheets + Google Apps Script** แทนฐานข้อมูลแบบดั้งเดิม

## Tech Stack

- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS v4
- **State & Forms**: React Context, react-hook-form, zod
- **Backend Gateway**: Google Apps Script (Web App) ทำหน้าที่เชื่อมต่อ Google Sheets
- **Database**: Google Sheet 4 ชีต (`Users`, `Classes`, `TestResults`, `Standards`)

เอกสารสถาปัตยกรรมและผังข้อมูลอยู่ที่ [`docs/architecture.md`](docs/architecture.md)

## โครงสร้างสำคัญ

```
apps-script/          โค้ด Google Apps Script พร้อมชุดข้อมูลเกณฑ์มาตรฐาน
docs/                 เอกสารประกอบ (แนะนำให้อ่าน setup.md ก่อน)
src/app/              เพจหลัก (Landing, Dashboard, Tests, Classes)
src/components/       ฟอร์มและ UI แบบ Tailwind
src/lib/              Utilities, ประเภทข้อมูล, client API
src/providers/        Session context
```

## การติดตั้งและใช้งาน

### 1. Clone โปรเจค
```bash
git clone <repository-url>
cd WTHFitnessApp
```

### 2. ติดตั้ง Dependencies
```bash
npm install
```

### 3. ตั้งค่า Google Apps Script (สำคัญ!)
📋 **อ่านไฟล์ [docs/gas-setup.md](docs/gas-setup.md) สำหรับคำแนะนำการตั้งค่าแบบละเอียด**

**ขั้นตอนสั้น:**
1. สร้าง Google Sheets ใหม่
2. สร้าง Apps Script จากโค้ดใน `apps-script/main.gs`
3. รันสคริปต์สร้าง API Keys:
   ```bash
   node generate-keys.mjs
   ```
4. ตั้งค่า Script Properties ใน Apps Script
5. Deploy เป็น Web App

### 4. ตั้งค่า Environment Variables
ไฟล์ `.env.local` มีการตั้งค่าเบื้องต้นแล้ว แค่ใส่ URL ของ Apps Script:
```env
NEXT_PUBLIC_GAS_BASE_URL=YOUR_DEPLOYED_WEB_APP_URL_HERE
```

### 5. รันแอปพลิเคชัน
```bash
npm run dev
```

### 6. เปิดเบราว์เซอร์
ไปที่ [http://localhost:3000](http://localhost:3000)

### 7. ทดสอบการทำงาน
- สร้างบัญชีใหม่
- เข้าสู่ระบบ  
- บันทึกผลการทดสอบ
- ดูสถิติในหน้า Dashboard

## เชื่อมต่อกับ Google Sheets จริง

ทำตามเอกสาร [`docs/setup.md`](docs/setup.md) ซึ่งครอบคลุม:

1. สร้างสำเนา Google Sheet และเติม header ให้ตรงตามข้อกำหนด
2. เปิดโค้ดใน `apps-script/main.gs` ใน Apps Script, ตั้งค่า Script Properties (`API_KEY`, `PASSWORD_PEPPER`, `SHEET_ID`) แล้วรันฟังก์ชัน `initializeStandards`
3. Deploy เป็น Web App (Execute as: you, Access: anyone) และเก็บ URL
4. ตั้งค่า environment variables บนเครื่องหรือใน Vercel:

   ```bash
   # .env.local
   NEXT_PUBLIC_GAS_BASE_URL="https://script.google.com/macros/s/XXXX/exec"
   NEXT_PUBLIC_GAS_API_KEY="API_KEY ที่ตั้งไว้ใน Script Properties"
   ```

   ตั้งค่า `NEXT_PUBLIC_USE_MOCKS=false` หากต้องการปิด mock

## สคริปต์ Google Apps Script

- รองรับ action: `register`, `login`, `createClass`, `joinClass`, `recordTest`, `studentDashboard`, `instructorDashboard`, `standards`
- ใช้ SHA-256 (บวก pepper) เก็บรหัสผ่านในชีต `Users`
- ออก Token ภายใน (HMAC + TTL 12 ชม.) เพื่อปกป้อง endpoint
- ฟังก์ชัน `initializeStandards()` จะบันทึกชุดข้อมูลเกณฑ์สำหรับ 5 การทดสอบตามไฟล์ PDF `18.pdf`

รายละเอียดเพิ่มเติมดูใน [`apps-script/main.gs`](apps-script/main.gs)

## การ Deploy

1. ติดตั้ง dependencies และ build

   ```bash
   npm run build
   ```

2. Deploy บน Vercel หรือแพลตฟอร์มที่รองรับ Next.js โดยกำหนด environment variables เหมือนใน `.env.local`
3. ตรวจสอบว่า URL ของ Apps Script เปิดให้เข้าถึงได้ และ Google Sheet แชร์ให้ service account ของ Apps Script เรียบร้อย

## คำสั่งสำคัญ

| คำสั่ง            | ใช้ทำอะไร                              |
|-------------------|----------------------------------------|
| `npm run dev`     | เริ่มเซิร์ฟเวอร์พร้อม mock API       |
| `npm run lint`    | ตรวจสอบคุณภาพโค้ด (ESLint + TypeScript) |
| `npm run build`   | สร้างไฟล์พร้อม deploy                 |

## Next Steps

- ปรับแต่ง UI/UX เพิ่มเติมตาม branding ของสถานศึกษา
- สร้างฟังก์ชันส่งออก PDF รายงานรายบุคคล/รายชั้นเรียน (สามารถเริ่มจาก endpoint ใน Apps Script)
- เพิ่มระบบรีเฟรช token หรือ Single Sign-On ตามความต้องการ

> หากมีคำถามเกี่ยวกับการตั้งค่า Google Sheets หรือ Apps Script ให้ดูที่ [`docs/setup.md`](docs/setup.md) แล้วส่ง Issue/PR ได้ตามสะดวกครับ
