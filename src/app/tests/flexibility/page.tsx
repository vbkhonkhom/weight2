"use client";

import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function FlexibilityTestPage() {
  const router = useRouter();

  return (
    <AppShell 
      title="ทดสอบความยืดหยุ่น" 
      description="ทดสอบ Sit and Reach เพื่อวัดความยืดหยุ่นของกล้ามเนื้อหลังและขาหลัง"
      actions={
        <Button variant="secondary" onClick={() => router.back()}>
          กลับ
        </Button>
      }
    >
      <div className="max-w-2xl mx-auto">
        <Card className="p-8">
          <div className="text-center text-gray-500">
            <div className="text-4xl mb-4">🤸</div>
            <h2 className="text-xl font-semibold mb-2">ทดสอบความยืดหยุ่น</h2>
            <p className="mb-4">หน้านี้อยู่ระหว่างการพัฒนา</p>
            <p className="text-sm text-gray-600 mb-6">
              จะมีการทดสอบ Sit and Reach เพื่อวัดความยืดหยุ่นของร่างกาย
            </p>
            <Button onClick={() => router.push('/dashboard')}>
              กลับสู่หน้าหลัก
            </Button>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}