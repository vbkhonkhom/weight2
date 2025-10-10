"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/providers/session-provider";

// Standards management data structure
interface Standard {
  id: string;
  testType: "bmi" | "flexibility" | "strength" | "endurance";
  ageGroup: string;
  gender: "male" | "female";
  excellent: { min: number; max: number };
  good: { min: number; max: number };
  average: { min: number; max: number };
  belowAverage: { min: number; max: number };
  poor: { min: number; max: number };
  unit: string;
  description: string;
}

const mockStandards: Standard[] = [
  {
    id: "bmi-18-25-male",
    testType: "bmi",
    ageGroup: "18-25",
    gender: "male",
    excellent: { min: 18.5, max: 22.9 },
    good: { min: 23.0, max: 24.9 },
    average: { min: 25.0, max: 29.9 },
    belowAverage: { min: 30.0, max: 34.9 },
    poor: { min: 35.0, max: 999 },
    unit: "kg/m²",
    description: "ดัชนีมวลกายสำหรับชายอายุ 18-25 ปี"
  },
  {
    id: "flexibility-18-25-female",
    testType: "flexibility",
    ageGroup: "18-25",
    gender: "female",
    excellent: { min: 15, max: 999 },
    good: { min: 12, max: 14 },
    average: { min: 8, max: 11 },
    belowAverage: { min: 4, max: 7 },
    poor: { min: 0, max: 3 },
    unit: "cm",
    description: "ความยืดหยุ่นสำหรับหญิงอายุ 18-25 ปี"
  }
];

export default function StandardsPage() {
  const router = useRouter();
  const { session } = useSession();
  const [selectedTestType, setSelectedTestType] = useState<string>("all");
  const [editingStandard, setEditingStandard] = useState<Standard | null>(null);
  const [isCreateMode, setIsCreateMode] = useState(false);

  const testTypes = [
    { value: "all", label: "ทั้งหมด" },
    { value: "bmi", label: "BMI" },
    { value: "flexibility", label: "ความยืดหยุ่น" },
    { value: "strength", label: "กำลังกล้ามเนื้อ" },
    { value: "endurance", label: "ความอดทน" }
  ];

  const filteredStandards = selectedTestType === "all" 
    ? mockStandards 
    : mockStandards.filter(s => s.testType === selectedTestType);

  const getTestTypeLabel = (testType: string) => {
    const type = testTypes.find(t => t.value === testType);
    return type ? type.label : testType;
  };

  const getGenderLabel = (gender: string) => {
    return gender === "male" ? "ชาย" : "หญิง";
  };

  const getRatingColor = (rating: string) => {
    switch (rating) {
      case "excellent": return "bg-green-100 text-green-800 border-green-200";
      case "good": return "bg-blue-100 text-blue-800 border-blue-200";
      case "average": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "belowAverage": return "bg-orange-100 text-orange-800 border-orange-200";
      case "poor": return "bg-red-100 text-red-800 border-red-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getRatingLabel = (rating: string) => {
    switch (rating) {
      case "excellent": return "ดีเยี่ยม";
      case "good": return "ดี";
      case "average": return "ปานกลาง";
      case "belowAverage": return "ต่ำกว่าปกติ";
      case "poor": return "ต้องปรับปรุง";
      default: return rating;
    }
  };

  return (
    <AppShell 
      title="เกณฑ์มาตรฐาน" 
      description="จัดการเกณฑ์การประเมินผลการทดสอบสมรรถภาพกาย"
      actions={
        <div className="flex items-center gap-3">
          <select 
            value={selectedTestType}
            onChange={(e) => setSelectedTestType(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
          >
            {testTypes.map(type => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
          {session?.user?.role === "instructor" && (
            <Button onClick={() => setIsCreateMode(true)}>
              + เพิ่มเกณฑ์ใหม่
            </Button>
          )}
          <Button variant="secondary" onClick={() => router.back()}>
            กลับ
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Standards List */}
        <div className="grid grid-cols-1 gap-6">
          {filteredStandards.map((standard) => (
            <Card key={standard.id} className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {getTestTypeLabel(standard.testType)} - {getGenderLabel(standard.gender)} ({standard.ageGroup} ปี)
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">{standard.description}</p>
                </div>
                {session?.user?.role === "instructor" && (
                  <div className="flex gap-2">
                    <Button variant="ghost" onClick={() => setEditingStandard(standard)}>
                      แก้ไข
                    </Button>
                  </div>
                )}
              </div>

              {/* Rating Scale */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                {Object.entries({
                  excellent: standard.excellent,
                  good: standard.good,
                  average: standard.average,
                  belowAverage: standard.belowAverage,
                  poor: standard.poor
                }).map(([rating, range]) => (
                  <div 
                    key={rating}
                    className={`p-3 rounded-lg border text-center ${getRatingColor(rating)}`}
                  >
                    <div className="font-semibold text-sm mb-1">
                      {getRatingLabel(rating)}
                    </div>
                    <div className="text-xs">
                      {range.max === 999 ? `${range.min}+ ${standard.unit}` : 
                       range.min === range.max ? `${range.min} ${standard.unit}` :
                       `${range.min}-${range.max} ${standard.unit}`}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>

        {filteredStandards.length === 0 && (
          <Card className="p-8">
            <div className="text-center text-gray-500">
              <div className="text-4xl mb-2">📋</div>
              <p>ไม่พบเกณฑ์มาตรฐานสำหรับการทดสอบนี้</p>
            </div>
          </Card>
        )}
      </div>

      {/* Create/Edit Modal placeholder */}
      {(isCreateMode || editingStandard) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <h2 className="text-xl font-semibold mb-4">
              {isCreateMode ? "เพิ่มเกณฑ์ใหม่" : "แก้ไขเกณฑ์"}
            </h2>
            
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    ประเภทการทดสอบ
                  </label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-lg">
                    <option value="bmi">BMI</option>
                    <option value="flexibility">ความยืดหยุ่น</option>
                    <option value="strength">กำลังกล้ามเนื้อ</option>
                    <option value="endurance">ความอดทน</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    เพศ
                  </label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-lg">
                    <option value="male">ชาย</option>
                    <option value="female">หญิง</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  ช่วงอายุ
                </label>
                <Input placeholder="เช่น 18-25" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  คำอธิบาย
                </label>
                <Textarea placeholder="คำอธิบายเกณฑ์การประเมิน" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ช่วงเกณฑ์การประเมิน
                </label>
                <div className="space-y-3">
                  {["excellent", "good", "average", "belowAverage", "poor"].map((rating) => (
                    <div key={rating} className="grid grid-cols-4 gap-2 items-center">
                      <label className="text-sm font-medium">
                        {getRatingLabel(rating)}:
                      </label>
                      <Input placeholder="ค่าต่ำสุด" />
                      <Input placeholder="ค่าสูงสุด" />
                      <Input placeholder="หน่วย" />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <Button 
                variant="secondary" 
                onClick={() => {
                  setIsCreateMode(false);
                  setEditingStandard(null);
                }}
              >
                ยกเลิก
              </Button>
              <Button>
                {isCreateMode ? "สร้าง" : "บันทึก"}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </AppShell>
  );
}