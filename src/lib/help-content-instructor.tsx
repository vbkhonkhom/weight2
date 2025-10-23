import { HelpSection, HelpSteps, HelpList, HelpWarning, HelpTip } from "@/components/ui/help-dialog";

export const InstructorHelpContent = {
  reports: (
    <>
      <HelpSection title="📊 กราฟและข้อมูลแสดงอะไร?">
        <div className="space-y-4">
          <div>
            <h4 className="font-semibold mb-2">1. กราฟความก้าวหน้า (Progress Chart):</h4>
            <HelpList items={[
              "แสดงค่าเฉลี่ย ก่อน (สีฟ้า) และ หลัง (สีเขียว) ของแต่ละการทดสอบ",
              "เปรียบเทียบการพัฒนาในแต่ละด้าน (BMI, ความยืดหยุ่น, แรงกำลัง ฯลฯ)"
            ]} />
          </div>

          <div>
            <h4 className="font-semibold mb-2">2. กราฟเปรียบเทียบเชิง (Comparison Line Chart):</h4>
            <HelpList items={[
              "แสดง % การพัฒนาเป็นเส้นกราฟ",
              "เห็นภาพรวมว่าการทดสอบใดมีการพัฒนามากที่สุด"
            ]} />
          </div>

          <div>
            <h4 className="font-semibold mb-2">3. กราฟวงกลม (Distribution Pie Chart):</h4>
            <HelpList items={[
              "แสดงสัดส่วนการประเมินผล (ดีมาก, ดี, ปานกลาง, ควรปรับปรุง)",
              "ดูภาพรวมระดับความสามารถของนักเรียนทั้งหมด"
            ]} />
          </div>
        </div>
      </HelpSection>

      <HelpSection title="📊 ข้อมูลสถิติมาจากไหน?">
        <HelpList items={[
          "นักเรียนทั้งหมด: จำนวนนักเรียนที่ทดสอบในช่องที่เลือก (หรือทั้งหมด)",
          "ทดสอบแล้ว: จำนวนนักเรียนที่มีผลการทดสอบครบทั้งก่อนและหลัง",
          "การพัฒนาเฉลี่ย: คำนวณจาก % การพัฒนาของนักเรียนทุกคน",
          "สถิติตะละช่อง: แสดงรายละเอียดแยกตามตอนที่เรียน"
        ]} />
      </HelpSection>

      <HelpSection title="📥 วิธีการ Export รายงาน">
        <div className="space-y-4">
          <div>
            <h4 className="font-semibold mb-2">Export PDF:</h4>
            <HelpSteps steps={[
              "กดปุ่ม 'Export PDF' มุมบนขวา",
              "เลือกตัวกรองข้อมูล (ช่องเรียน, ประเภทการทดสอบ) ถ้าต้องการ",
              "รอซักครู่ ระบบจะสร้างไฟล์ PDF",
              "ดาวน์โหลดไฟล์ไปเก็บหรือแชร์"
            ]} />
            <HelpTip>
              ไฟล์ PDF เหมาะสำหรับพิมพ์แจกหรือนำเสนอในที่ประชุม
            </HelpTip>
          </div>

          <div>
            <h4 className="font-semibold mb-2">Export Excel:</h4>
            <HelpSteps steps={[
              "กดปุ่ม 'Export Excel'",
              "ได้ไฟล์ .xlsx ที่เปิดด้วย Microsoft Excel หรือ Google Sheets",
              "สามารถนำไปวิเคราะห์เพิ่มเติม หรือทำกราฟเอง"
            ]} />
            <HelpTip>
              ไฟล์ Excel เหมาะสำหรับการวิเคราะห์ข้อมูลเพิ่มเติม
            </HelpTip>
          </div>
        </div>
      </HelpSection>

      <HelpSection title="🔍 การใช้ตัวกรอง">
        <div className="space-y-3">
          <div>
            <strong>ช่องเรียน:</strong>
            <p className="text-sm ml-4">เลือก "ทั้งหมด" เพื่อดูข้อมูลรวมทุกช่อง หรือเลือกช่องเรียนเฉพาะ</p>
          </div>
          <div>
            <strong>ประเภทการทดสอบ:</strong>
            <p className="text-sm ml-4">เลือก "ทั้งหมด" เพื่อดูทุกประเภท หรือเลือกเฉพาะ BMI, แรงบีบมือ ฯลฯ</p>
          </div>
        </div>
        <HelpTip>
          กรองข้อมูลเพื่อมุ่งเน้นวิเคราะห์เฉพาะที่สนใจ
        </HelpTip>
      </HelpSection>

      <HelpSection title="💡 เคล็ดลับ">
        <HelpList items={[
          "ดูรายงานทุกสัปดาห์เพื่อติดตามความก้าวหน้า",
          "Export PDF เมื่อต้องการนำเสนอผู้บริหาร",
          "Export Excel เมื่อต้องการวิเคราะห์เชิงลึก",
          "เปรียบเทียบผลระหว่างช่องเรียนเพื่อปรับวิธีสอน"
        ]} />
      </HelpSection>
    </>
  ),

  storage: (
    <>
      <HelpSection title="📊 หน้านี้คืออะไร?">
        <p>
          หน้า "จัดการพื้นที่เก็บข้อมูล" แสดงสถิติการใช้งาน Google Sheets และเครื่องมือจัดการข้อมูล
        </p>
      </HelpSection>

      <HelpSection title="📖 เข้าใจข้อมูลที่แสดง">
        <div className="space-y-3">
          <div>
            <strong>จำนวน Cell ที่ใช้:</strong>
            <p className="text-sm ml-4">จำนวนช่องข้อมูลทั้งหมดที่บันทึกไว้ใน Google Sheets (เช่น 187,000 cells)</p>
          </div>
          <div>
            <strong>เปอร์เซ็นต์การใช้งาน:</strong>
            <p className="text-sm ml-4">ใช้ไปกี่ % ของพื้นที่ทั้งหมด (Google Sheets จำกัดที่ 10 ล้าน cells)</p>
          </div>
        </div>
        <HelpTip>
          ถ้าใช้เกิน 80% ควร Archive หรือ Cleanup ข้อมูลเก่า
        </HelpTip>
      </HelpSection>

      <HelpSection title="🔧 เครื่องมือที่มี">
        <div className="space-y-4">
          <div>
            <h4 className="font-semibold mb-2">1. ดูสถิติ (View Stats):</h4>
            <HelpList items={[
              "แสดงจำนวนข้อมูลแต่ละประเภท",
              "ดูว่ามีนักเรียนกี่คน, ชั้นเรียนกี่ชั้น, การทดสอบกี่ครั้ง"
            ]} />
          </div>

          <div>
            <h4 className="font-semibold mb-2">2. Archive ข้อมูลเก่า:</h4>
            <HelpList items={[
              "ย้ายข้อมูลเก่าที่ไม่ใช้แล้วไปเก็บ",
              "ช่วยลดพื้นที่ใช้งาน",
              "ข้อมูลยังดูได้ แต่แยกออกจากข้อมูลปัจจุบัน"
            ]} />
            <HelpTip>
              Archive เมื่อจบเทอมหรือจบปีการศึกษา
            </HelpTip>
          </div>

          <div>
            <h4 className="font-semibold mb-2">3. Cleanup ข้อมูลซ้ำ:</h4>
            <HelpList items={[
              "ลบข้อมูลที่ซ้ำกัน",
              "ลบข้อมูลที่ไม่สมบูรณ์",
              "ปรับปรุงประสิทธิภาพระบบ"
            ]} />
            <HelpWarning>
              แนะนำให้ Export ข้อมูลสำรองก่อน Cleanup
            </HelpWarning>
          </div>

          <div>
            <h4 className="font-semibold mb-2">4. ลบข้อมูลทั้งหมด:</h4>
            <HelpList items={[
              "ลบข้อมูลทั้งระบบ (ใช้เฉพาะเมื่อต้องการเริ่มใหม่)",
              "ไม่สามารถกู้คืนได้!"
            ]} />
            <HelpWarning>
              <strong>ข้อมูลที่ลบแล้วกู้คืนไม่ได้!</strong> Export สำรองก่อนเสมอ
            </HelpWarning>
          </div>
        </div>
      </HelpSection>

      <HelpSection title="⚠️ ข้อควรระวัง">
        <HelpList items={[
          "Archive และ Cleanup ไม่สามารถย้อนกลับได้",
          "Export ข้อมูลสำรองก่อนทุกครั้ง",
          "ลบข้อมูลทั้งหมดเฉพาะเมื่อแน่ใจ 100%"
        ]} />
      </HelpSection>
    </>
  ),

  classes: (
    <>
      <HelpSection title="🎓 หน้านี้คืออะไร?">
        <p>
          หน้า "จัดการชั้นเรียน" ใช้สำหรับสร้างชั้นเรียนใหม่ และจัดการนักเรียนในแต่ละชั้น
        </p>
      </HelpSection>

      <HelpSection title="➕ วิธีสร้างชั้นเรียน">
        <HelpSteps steps={[
          "กดปุ่ม '+ สร้างชั้นเรียน'",
          "กรอกข้อมูล:",
          "  • ชื่อชั้นเรียน (เช่น 'ม.1/1', 'ป.ตรี ชั้นปีที่ 1')",
          "  • ภาคการศึกษา (เช่น '2/2567')",
          "  • ปีการศึกษา (เช่น '2567')",
          "กดปุ่ม 'สร้าง'",
          "ระบบจะสร้างชั้นเรียนและรหัสชั้นเรียนอัตโนมัติ"
        ]} />
      </HelpSection>

      <HelpSection title="🔑 รหัสชั้นเรียนคืออะไร?">
        <p className="mb-3">
          รหัสชั้นเรียนเป็นรหัส <strong>6 หลัก</strong> ที่ระบบสร้างอัตโนมัติ (เช่น ABC123)
        </p>
        <HelpList items={[
          "ใช้สำหรับให้นักเรียนเข้าร่วมชั้นเรียน",
          "แต่ละชั้นเรียนมีรหัสไม่ซ้ำกัน",
          "สามารถคัดลอกรหัสเพื่อแจกนักเรียน"
        ]} />
        <HelpTip>
          แจกรหัสชั้นเรียนให้นักเรียนผ่าน Line, Email, หรือเขียนบนกระดาน
        </HelpTip>
      </HelpSection>

      <HelpSection title="👥 จัดการนักเรียน">
        <div className="space-y-4">
          <div>
            <h4 className="font-semibold mb-2">ดูรายชื่อนักเรียน:</h4>
            <HelpSteps steps={[
              "คลิกที่การ์ดชั้นเรียนที่ต้องการ",
              "จะแสดงรายชื่อนักเรียนทั้งหมด",
              "ดูข้อมูล: ชื่อ, อีเมล, วันที่เข้าร่วม"
            ]} />
          </div>

          <div>
            <h4 className="font-semibold mb-2">นำนักเรียนออก:</h4>
            <HelpSteps steps={[
              "เปิดรายชื่อนักเรียน",
              "กดปุ่ม 'นำออก' ข้างชื่อนักเรียน",
              "ยืนยันการนำออก"
            ]} />
            <HelpWarning>
              นักเรียนที่นำออกจะไม่สามารถดูข้อมูลชั้นเรียนได้อีก
            </HelpWarning>
          </div>

          <div>
            <h4 className="font-semibold mb-2">Import นักเรียนจาก Excel:</h4>
            <HelpSteps steps={[
              "เตรียมไฟล์ Excel ตามรูปแบบที่กำหนด",
              "กดปุ่ม 'Import นักเรียน'",
              "เลือกไฟล์และอัปโหลด",
              "ระบบจะเพิ่มนักเรียนอัตโนมัติ"
            ]} />
            <HelpTip>
              ดาวน์โหลดไฟล์ตัวอย่างได้ที่ปุ่ม 'ดาวน์โหลดรูปแบบ Excel'
            </HelpTip>
          </div>
        </div>
      </HelpSection>

      <HelpSection title="✏️ แก้ไข/ลบชั้นเรียน">
        <HelpList items={[
          "แก้ไข: กดปุ่ม 'แก้ไข' ที่การ์ดชั้นเรียน → แก้ไขข้อมูล → บันทึก",
          "ลบ: กดปุ่ม 'ลบ' ที่การ์ดชั้นเรียน → ยืนยัน (ข้อมูลจะหายทั้งหมด!)"
        ]} />
        <HelpWarning>
          การลบชั้นเรียนจะลบข้อมูลนักเรียนและผลการทดสอบทั้งหมด กู้คืนไม่ได้!
        </HelpWarning>
      </HelpSection>

      <HelpSection title="💡 เคล็ดลับ">
        <HelpList items={[
          "ตั้งชื่อชั้นเรียนให้ชัดเจน เช่น 'ม.1/1 เทอม 2/2567'",
          "แจกรหัสชั้นเรียนในวันแรกของการเรียน",
          "ตรวจสอบรายชื่อนักเรียนหลังแจกรหัส 1-2 วัน",
          "สร้างชั้นเรียนแยกตามเทอมเพื่อง่ายต่อการจัดการ"
        ]} />
      </HelpSection>
    </>
  ),

  standards: (
    <>
      <HelpSection title="📏 หน้านี้คืออะไร?">
        <p>
          หน้า "เกณฑ์มาตรฐาน" ใช้จัดการเกณฑ์การประเมินผลการทดสอบสมรรถภาพ
        </p>
        <p className="mt-2">
          เกณฑ์นี้ใช้ในการแปลงค่าที่วัดได้ (เช่น BMI 22) เป็นผลประเมิน (เช่น "ดี", "ปกติ")
        </p>
      </HelpSection>

      <HelpSection title="📊 ดูเกณฑ์มาตรฐาน">
        <HelpList items={[
          "แสดงเกณฑ์แยกตามประเภทการทดสอบ (BMI, แรงบีบมือ, ความยืดหยุ่น ฯลฯ)",
          "แต่ละเกณฑ์จัดกลุ่มตามช่วงอายุและเพศ",
          "มีตัวเลขขั้นต่ำ-สูงสุด สำหรับแต่ละระดับ"
        ]} />
        <HelpTip>
          เกณฑ์เริ่มต้นมาจากมาตรฐานกระทรวงศึกษาธิการ แต่สามารถปรับแต่งได้
        </HelpTip>
      </HelpSection>

      <HelpSection title="✏️ แก้ไขเกณฑ์">
        <HelpSteps steps={[
          "คลิกที่เกณฑ์ที่ต้องการแก้ไข",
          "กดปุ่ม 'แก้ไข'",
          "แก้ไขค่าตัวเลขในแต่ละช่วง",
          "กด 'บันทึก'"
        ]} />
        <HelpWarning>
          การแก้ไขเกณฑ์จะมีผลกับการประเมินผลใหม่ทั้งหมด
        </HelpWarning>
      </HelpSection>

      <HelpSection title="❌ ลบเกณฑ์">
        <HelpSteps steps={[
          "คลิกที่เกณฑ์ที่ต้องการลบ",
          "กดปุ่ม 'ลบ'",
          "ยืนยันการลบ"
        ]} />
        <HelpWarning>
          ลบเกณฑ์แล้วจะไม่สามารถประเมินผลการทดสอบประเภทนั้นได้
        </HelpWarning>
      </HelpSection>

      <HelpSection title="➕ เพิ่มเกณฑ์ใหม่">
        <HelpSteps steps={[
          "กดปุ่ม '+ เพิ่มเกณฑ์ใหม่'",
          "เลือกประเภทการทดสอบ",
          "กำหนดช่วงอายุและเพศ",
          "กรอกค่าขั้นต่ำ-สูงสุด สำหรับแต่ละระดับ:",
          "  • ดีมาก (Excellent)",
          "  • ดี (Good)",
          "  • ปานกลาง (Fair)",
          "  • ควรปรับปรุง (Needs Improvement)",
          "กด 'สร้าง'"
        ]} />
        <HelpTip>
          ใช้เพิ่มเกณฑ์เฉพาะทางสำหรับนักกีฬา หรือเกณฑ์ที่ยากขึ้น
        </HelpTip>
      </HelpSection>

      <HelpSection title="📝 ตัวอย่างเกณฑ์ BMI">
        <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left pb-2">ระดับ</th>
                <th className="text-left pb-2">ช่วง BMI</th>
                <th className="text-left pb-2">ความหมาย</th>
              </tr>
            </thead>
            <tbody className="space-y-1">
              <tr>
                <td className="py-1">ดีมาก</td>
                <td>18.5-22.9</td>
                <td>น้ำหนักเหมาะสม</td>
              </tr>
              <tr>
                <td className="py-1">ดี</td>
                <td>23.0-24.9</td>
                <td>น้ำหนักเกินเล็กน้อย</td>
              </tr>
              <tr>
                <td className="py-1">ปานกลาง</td>
                <td>25.0-29.9</td>
                <td>น้ำหนักเกิน</td>
              </tr>
              <tr>
                <td className="py-1">ควรปรับปรุง</td>
                <td>≥ 30.0</td>
                <td>อ้วน</td>
              </tr>
            </tbody>
          </table>
        </div>
      </HelpSection>

      <HelpSection title="💡 เคล็ดลับ">
        <HelpList items={[
          "ใช้เกณฑ์มาตรฐานที่มีอยู่ก่อน ถ้าไม่มีเหตุผลพิเศษ",
          "ปรับเกณฑ์เฉพาะเมื่อต้องการความยากขึ้น (เช่น สำหรับนักกีฬา)",
          "บันทึกเกณฑ์เก่าไว้ก่อนแก้ไข (ถ่ายภาพหน้าจอ)",
          "เช็คว่าเกณฑ์ใหม่ไม่มีช่องว่างหรือทับซ้อนกัน"
        ]} />
      </HelpSection>
    </>
  ),
};

export default InstructorHelpContent;
