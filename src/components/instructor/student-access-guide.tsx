"use client";

import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { Clipboard, ClipboardCheck } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

interface StudentAccessGuideProps {
  classDisplayName: string;
  classCode: string;
  importedCount?: number;
  studentEmails?: string[];
  className?: string;
}

export function StudentAccessGuide({
  classDisplayName,
  classCode,
  importedCount,
  studentEmails = [],
  className,
}: StudentAccessGuideProps) {
  const [copiedGuide, setCopiedGuide] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedEmails, setCopiedEmails] = useState(false);

  const guideText = useMemo(() => {
    const baseSteps = [
      `1) ให้นักเรียนเปิดหน้า WTH Fitness App แล้วเลือกปุ่ม "ลงทะเบียน"`,
      `2) เลือกบทบาท "นักเรียน" และกรอกชื่อ-สกุล, เพศ, วันเดือนปีเกิด และอายุ`,
      `3) กรอกอีเมล (ควรใช้เมลเดียวกับที่ครูบันทึกไว้) และใส่รหัสชั้นเรียน ${classCode}`,
      `4) ระบบจะส่งรหัส OTP ไปที่อีเมล ให้กรอกในหน้า "ยืนยันรหัส OTP" เพื่อเปิดใช้งาน`,
      `5) เมื่อตั้งรหัสผ่านเสร็จ นักเรียนสามารถเข้าสู่ระบบด้วยอีเมลและรหัสผ่านของตนเอง`,
    ];

    const summary = `ขั้นตอนการเข้าใช้งานสำหรับนักเรียนชั้น ${classDisplayName}`;
    return [summary, ...baseSteps].join("\n");
  }, [classDisplayName, classCode]);

  const emailList = useMemo(() => {
    if (!studentEmails.length) return "";
    return studentEmails.join(", ");
  }, [studentEmails]);

  const handleCopy = async (
    value: string,
    setCopied: Dispatch<SetStateAction<boolean>>,
  ) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Failed to copy text", error);
    }
  };

  return (
    <Card className={cn("border-dashed border-border/70 bg-surface-strong/60", className)}>
      <CardHeader
        title="แจ้งนักเรียนเพื่อเข้าใช้งานระบบ"
        description={`แชร์ขั้นตอนการเริ่มใช้งานให้กับนักเรียนชั้น ${classDisplayName}`}
        action={
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => handleCopy(guideText, setCopiedGuide)}>
              {copiedGuide ? (
                <>
                  <ClipboardCheck className="mr-2 h-4 w-4" />
                  คัดลอกแล้ว
                </>
              ) : (
                <>
                  <Clipboard className="mr-2 h-4 w-4" />
                  คัดลอกข้อความ
                </>
              )}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => handleCopy(classCode, setCopiedCode)}>
              {copiedCode ? (
                <>
                  <ClipboardCheck className="mr-2 h-4 w-4" />
                  คัดลอกแล้ว
                </>
              ) : (
                <>
                  <Clipboard className="mr-2 h-4 w-4" />
                  คัดลอกรหัสชั้นเรียน
                </>
              )}
            </Button>
          </div>
        }
      />
      <CardContent className="space-y-4 text-sm text-muted">
        <Alert
          variant="warning"
          title="ระบบไม่ได้สร้างรหัสผ่านให้อัตโนมัติ"
          message="นักเรียนต้องลงทะเบียนด้วยตนเองและยืนยันอีเมลผ่านรหัส OTP ก่อนใช้งาน"
        />

        {typeof importedCount === "number" && (
          <div className="rounded-2xl bg-white/80 px-4 py-3 text-muted">
            นำเข้านักเรียนสำเร็จแล้ว {importedCount} คน
            {" • "}
            แชร์ขั้นตอนด้านล่างเพื่อให้ทุกคนเข้าใช้งานได้
          </div>
        )}

        <div className="rounded-2xl border border-border/60 bg-white px-4 py-4 text-sm text-muted">
          <ol className="list-decimal space-y-2 pl-5">
            <li>ให้นักเรียนเปิดหน้า WTH Fitness App แล้วเลือกปุ่ม “ลงทะเบียน”</li>
            <li>เลือกบทบาท “นักเรียน” และกรอกข้อมูลส่วนตัวให้ครบถ้วน</li>
            <li>
              กรอกอีเมล (ควรเป็นเมลที่ครูบันทึกไว้) และระบุรหัสชั้นเรียน{" "}
              <code className="rounded bg-accent/10 px-2 py-1 text-accent">{classCode}</code>
            </li>
            <li>ระบบจะส่งรหัส OTP ไปยังอีเมล ให้กรอกในหน้าตรวจสอบเพื่อเปิดใช้งาน</li>
            <li>เมื่อตั้งรหัสผ่านแล้ว นักเรียนเข้าสู่ระบบด้วยอีเมลและรหัสผ่านของตนเอง</li>
          </ol>
        </div>

        {studentEmails.length > 0 && (
          <div className="rounded-2xl border border-dashed border-border px-4 py-3">
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="font-medium text-primary">
                รายการอีเมลที่นำเข้า ({studentEmails.length})
              </span>
              <Button size="sm" variant="ghost" onClick={() => handleCopy(emailList, setCopiedEmails)}>
                {copiedEmails ? (
                  <>
                    <ClipboardCheck className="mr-2 h-4 w-4" />
                    คัดลอกแล้ว
                  </>
                ) : (
                  <>
                    <Clipboard className="mr-2 h-4 w-4" />
                    คัดลอกอีเมลทั้งหมด
                  </>
                )}
              </Button>
            </div>
            <p className="whitespace-pre-wrap break-words text-xs text-muted">
              {studentEmails.join(", ")}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
