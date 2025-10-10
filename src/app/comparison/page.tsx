"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useSession } from "@/providers/session-provider";

// Mock data for body composition measurements (19 points)
interface BodyMeasurement {
  id: string;
  name: string;
  unit: string;
  beforeValue?: number;
  afterValue?: number;
  category: "circumference" | "skinfold" | "length";
}

const bodyMeasurements: BodyMeasurement[] = [
  // Circumference measurements
  { id: "neck", name: "รอบคอ", unit: "cm", category: "circumference", beforeValue: 35.2, afterValue: 34.8 },
  { id: "chest", name: "รอบอก", unit: "cm", category: "circumference", beforeValue: 85.5, afterValue: 87.2 },
  { id: "waist", name: "รอบเอว", unit: "cm", category: "circumference", beforeValue: 78.3, afterValue: 76.1 },
  { id: "hip", name: "รอบสะโพก", unit: "cm", category: "circumference", beforeValue: 92.1, afterValue: 91.5 },
  { id: "arm_relaxed", name: "รอบแขนขณะพัก", unit: "cm", category: "circumference", beforeValue: 28.5, afterValue: 29.8 },
  { id: "arm_flexed", name: "รอบแขนขณะเกร็ง", unit: "cm", category: "circumference", beforeValue: 31.2, afterValue: 33.1 },
  { id: "forearm", name: "รอบปลายแขน", unit: "cm", category: "circumference", beforeValue: 25.3, afterValue: 26.1 },
  { id: "thigh", name: "รอบต้นขา", unit: "cm", category: "circumference", beforeValue: 52.8, afterValue: 54.2 },
  { id: "calf", name: "รอบน่อง", unit: "cm", category: "circumference", beforeValue: 35.1, afterValue: 36.3 },
  
  // Skinfold measurements
  { id: "tricep_skinfold", name: "ความหนาผิวหลังแขน", unit: "mm", category: "skinfold", beforeValue: 12.5, afterValue: 10.8 },
  { id: "bicep_skinfold", name: "ความหนาผิวหน้าแขน", unit: "mm", category: "skinfold", beforeValue: 8.2, afterValue: 7.1 },
  { id: "subscapular_skinfold", name: "ความหนาผิวใต้สะบัก", unit: "mm", category: "skinfold", beforeValue: 15.3, afterValue: 13.9 },
  { id: "suprailiac_skinfold", name: "ความหนาผิวเหนือสะโพก", unit: "mm", category: "skinfold", beforeValue: 18.7, afterValue: 16.2 },
  { id: "abdominal_skinfold", name: "ความหนาผิวหน้าท้อง", unit: "mm", category: "skinfold", beforeValue: 22.1, afterValue: 19.4 },
  { id: "thigh_skinfold", name: "ความหนาผิวต้นขา", unit: "mm", category: "skinfold", beforeValue: 16.8, afterValue: 15.2 },
  { id: "calf_skinfold", name: "ความหนาผิวน่อง", unit: "mm", category: "skinfold", beforeValue: 14.2, afterValue: 12.7 },
  
  // Length measurements
  { id: "height", name: "ส่วนสูง", unit: "cm", category: "length", beforeValue: 170.5, afterValue: 170.5 },
  { id: "arm_span", name: "ระยะกางแขน", unit: "cm", category: "length", beforeValue: 172.3, afterValue: 172.3 },
  { id: "leg_length", name: "ความยาวขา", unit: "cm", category: "length", beforeValue: 82.1, afterValue: 82.1 }
];

export default function ComparisonPage() {
  const router = useRouter();
  const { session } = useSession();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"table" | "chart">("table");

  const categories = [
    { value: "all", label: "ทั้งหมด" },
    { value: "circumference", label: "รอบส่วนต่างๆ" },
    { value: "skinfold", label: "ความหนาผิว" },
    { value: "length", label: "ความยาว" }
  ];

  const filteredMeasurements = selectedCategory === "all" 
    ? bodyMeasurements 
    : bodyMeasurements.filter(m => m.category === selectedCategory);

  const calculateChange = (before?: number, after?: number) => {
    if (!before || !after) return null;
    const change = after - before;
    const percentage = (change / before) * 100;
    return { absolute: change, percentage };
  };

  const getChangeColor = (change: number) => {
    if (Math.abs(change) < 0.1) return "text-gray-600";
    return change > 0 ? "text-green-600" : "text-red-600";
  };

  const getChangeIcon = (change: number) => {
    if (Math.abs(change) < 0.1) return "➖";
    return change > 0 ? "📈" : "📉";
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "circumference": return "📏";
      case "skinfold": return "📐";
      case "length": return "📊";
      default: return "📋";
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "circumference": return "bg-blue-50 border-blue-200 text-blue-800";
      case "skinfold": return "bg-orange-50 border-orange-200 text-orange-800";
      case "length": return "bg-green-50 border-green-200 text-green-800";
      default: return "bg-gray-50 border-gray-200 text-gray-800";
    }
  };

  return (
    <AppShell 
      title="เปรียบเทียบสัดส่วนร่างกาย" 
      description="เปรียบเทียบการเปลี่ยนแปลงสัดส่วนร่างกาย 19 จุดวัด ก่อนและหลังการเรียน"
      actions={
        <div className="flex items-center gap-3">
          <select 
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
          >
            {categories.map(cat => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
          
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setViewMode("table")}
              className={`px-3 py-1 rounded text-sm ${
                viewMode === "table" 
                  ? "bg-white shadow text-gray-900" 
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              ตาราง
            </button>
            <button
              onClick={() => setViewMode("chart")}
              className={`px-3 py-1 rounded text-sm ${
                viewMode === "chart" 
                  ? "bg-white shadow text-gray-900" 
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              กราฟ
            </button>
          </div>

          <Button variant="secondary" onClick={() => router.back()}>
            กลับ
          </Button>
        </div>
      }
    >
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="p-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">19</div>
            <div className="text-sm text-gray-600">จุดวัดทั้งหมด</div>
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">
              {filteredMeasurements.filter(m => {
                const change = calculateChange(m.beforeValue, m.afterValue);
                return change && change.absolute > 0;
              }).length}
            </div>
            <div className="text-sm text-gray-600">เพิ่มขึ้น</div>
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">
              {filteredMeasurements.filter(m => {
                const change = calculateChange(m.beforeValue, m.afterValue);
                return change && change.absolute < 0;
              }).length}
            </div>
            <div className="text-sm text-gray-600">ลดลง</div>
          </div>
        </Card>
      </div>

      {/* Data View */}
      {viewMode === "table" ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    จุดวัด
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    ประเภท
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    ก่อนเรียน
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    หลังเรียน
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    การเปลี่ยนแปลง
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredMeasurements.map((measurement) => {
                  const change = calculateChange(measurement.beforeValue, measurement.afterValue);
                  return (
                    <tr key={measurement.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {measurement.name}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getCategoryColor(measurement.category)}`}>
                          {getCategoryIcon(measurement.category)} {categories.find(c => c.value === measurement.category)?.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                        {measurement.beforeValue ? `${measurement.beforeValue} ${measurement.unit}` : "ไม่มีข้อมูล"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                        {measurement.afterValue ? `${measurement.afterValue} ${measurement.unit}` : "ไม่มีข้อมูล"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                        {change ? (
                          <div className={`font-medium ${getChangeColor(change.absolute)}`}>
                            {getChangeIcon(change.absolute)} {change.absolute > 0 ? "+" : ""}{change.absolute.toFixed(1)} {measurement.unit}
                            <div className="text-xs">
                              ({change.percentage > 0 ? "+" : ""}{change.percentage.toFixed(1)}%)
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card className="p-6">
          <div className="text-center text-gray-500 py-12">
            <div className="text-4xl mb-2">📊</div>
            <p>กราฟเปรียบเทียบ (จะพัฒนาต่อไป)</p>
            <p className="text-sm mt-2">จะแสดงกราฟเปรียบเทียบการเปลี่ยนแปลงแต่ละจุดวัด</p>
          </div>
        </Card>
      )}

      {filteredMeasurements.length === 0 && (
        <Card className="p-8">
          <div className="text-center text-gray-500">
            <div className="text-4xl mb-2">📏</div>
            <p>ไม่พบข้อมูลการวัดในหมวดหมู่นี้</p>
          </div>
        </Card>
      )}
    </AppShell>
  );
}