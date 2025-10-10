"use client";

import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function StrengthTestPage() {
  const router = useRouter();

  return (
    <AppShell 
      title="ทดสอบกำลังกล้ามเนื้อ" 
      description="ทดสอบ Hand Grip เพื่อวัดกำลังกล้ามเนื้อมือและแขน"
      actions={
        <Button variant="secondary" onClick={() => router.back()}>
          กลับ
        </Button>
      }
    >
      <div className="max-w-2xl mx-auto">
        <Card className="p-8">
          <div className="text-center text-gray-500">
            <div className="text-4xl mb-4">💪</div>
            <h2 className="text-xl font-semibold mb-2">ทดสอบกำลังกล้ามเนื้อ</h2>
            <p className="mb-4">หน้านี้อยู่ระหว่างการพัฒนา</p>
            <p className="text-sm text-gray-600 mb-6">
              จะมีการทดสอบ Hand Grip เพื่อวัดกำลังกำมือและแขน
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