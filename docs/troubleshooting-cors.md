# แก้ไขปัญหา CORS และการเชื่อมต่อ Google Apps Script

## สาเหตุของปัญหา "Failed to fetch"

ปัญหานี้เกิดจาก:
1. **CORS (Cross-Origin Resource Sharing)** - Google Apps Script ไม่อนุญาตให้เว็บไซต์อื่นเรียกใช้ได้โดยตรง
2. **การตั้งค่า Deploy ไม่ถูกต้อง** - Apps Script ต้อง deploy เป็น Web App ที่เปิดให้ทุกคนเข้าถึงได้

## วิธีแก้ไข Google Apps Script

### 1. ตรวจสอบ CORS Headers ใน Apps Script
เพิ่มโค้ดนี้ลงในไฟล์ `main.gs` ของคุณ:

```javascript
function doPost(e) {
  // เพิ่ม CORS headers
  const response = ContentService.createTextOutput();
  response.setMimeType(ContentService.MimeType.JSON);
  
  try {
    // ประมวลผล API request ตรงนี้
    const result = handleApiRequest(e);
    
    response.setContent(JSON.stringify(result));
    
    // ตั้งค่า CORS headers
    response.getHeaders()['Access-Control-Allow-Origin'] = '*';
    response.getHeaders()['Access-Control-Allow-Methods'] = 'POST, GET, OPTIONS';
    response.getHeaders()['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
    
    return response;
  } catch (error) {
    const errorResponse = {
      success: false,
      message: error.message || 'เกิดข้อผิดพลาด'
    };
    
    response.setContent(JSON.stringify(errorResponse));
    response.getHeaders()['Access-Control-Allow-Origin'] = '*';
    
    return response;
  }
}

function doGet(e) {
  // จัดการ OPTIONS request สำหรับ CORS preflight
  const response = ContentService.createTextOutput();
  response.setMimeType(ContentService.MimeType.JSON);
  
  response.getHeaders()['Access-Control-Allow-Origin'] = '*';
  response.getHeaders()['Access-Control-Allow-Methods'] = 'POST, GET, OPTIONS';
  response.getHeaders()['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
  
  response.setContent(JSON.stringify({ message: 'CORS preflight OK' }));
  return response;
}
```

### 2. ตรวจสอบการ Deploy

1. **ใน Apps Script Editor:**
   - คลิก "Deploy" > "Manage deployments"
   - ตรวจสอบว่า Type = "Web app"
   - Execute as = "Me (your-email@gmail.com)"
   - Who has access = "Anyone" ⚠️ **สำคัญมาก**

2. **หากยังไม่ได้ deploy:**
   - คลิก "Deploy" > "New deployment"
   - เลือก Type: "Web app"
   - Execute as: "Me"
   - Who has access: "Anyone"
   - คลิก "Deploy"

### 3. การทดสอบ Apps Script

ทดสอบ URL โดยตรงใน browser:
```
https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec?action=test
```

ควรได้ response กลับมา ไม่ใช่หน้า error

## วิธีแก้ไขชั่วคราว

ระบบได้เพิ่ม **Fallback Mode** แล้ว:
- หากไม่สามารถเชื่อมต่อ Google Apps Script ได้
- ระบบจะสลับไปใช้ Mock Data ชั่วคราว
- ให้คุณสามารถทดสอบ UI ได้ต่อไป

## ขั้นตอนการ Debug

### 1. เปิด Browser DevTools (F12)
```
Console Tab: ดูข้อความ error ละเอียด
Network Tab: ดูการเรียก API และ response
```

### 2. ทดสอบ Apps Script โดยตรง
```bash
curl -X POST "YOUR_APPS_SCRIPT_URL" \
  -H "Content-Type: application/json" \
  -d '{"action": "test"}'
```

### 3. ตรวจสอบ Environment Variables
```
NEXT_PUBLIC_GAS_BASE_URL=https://script.google.com/macros/s/.../exec
NEXT_PUBLIC_GAS_API_KEY=194962269b518ccc319fce2c3fc8389466845ff31fb91a39749561a43919b58d
NEXT_PUBLIC_USE_MOCKS=false
```

## คำแนะนำเพิ่มเติม

1. **ใช้ HTTPS เสมอ** - Google Apps Script ต้องใช้ HTTPS
2. **ตรวจสอบ Quota** - Google Apps Script มี limit การใช้งาน
3. **เก็บ Log** - เพิ่ม console.log ใน Apps Script เพื่อ debug

## หากยังแก้ไม่ได้

ลอง Deploy Apps Script ใหม่:
1. ใน Apps Script เปลี่ยน version เป็น "New"
2. Deploy ใหม่
3. อัปเดต URL ในไฟล์ .env.local
4. Restart Next.js development server