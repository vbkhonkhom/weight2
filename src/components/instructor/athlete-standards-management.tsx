"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft, 
  Trophy, 
  Save, 
  RotateCcw,
  HelpCircle,
  AlertCircle,
} from "lucide-react";
import { ATHLETE_STANDARDS } from "@/lib/manual-standards-athlete";
import { ControlledHelpDialog, HelpSection, HelpSteps, HelpList, HelpWarning, HelpTip } from "@/components/ui/help-dialog";
import type { TestType } from "@/lib/types";

interface AthleteStandardsManagementProps {
  onBack: () => void;
}

type StandardRow = {
  testType: TestType;
  gender: "male" | "female";
  ageMin: number;
  ageMax: number;
  category: string;
  minValue: number | null;
  maxValue: number | null;
  comparison: "range" | "threshold";
};

const TEST_TYPE_LABELS: Record<TestType, string> = {
  bmi: "ดัชนีมวลกาย (BMI)",
  sit_and_reach: "ความยืดหยุ่น (นั่งงอตัว)",
  hand_grip: "แรงบีบมือ",
  chair_stand: "ความอดทนกล้ามเนื้อ (ลุกนั่ง)",
  step_up: "ความอดทนหัวใจและปอด (ขึ้นบันได)",
};

const CATEGORY_COLORS: Record<string, string> = {
  "ดีเยี่ยม": "bg-green-100 text-green-800 border-green-200",
  "ดี": "bg-blue-100 text-blue-800 border-blue-200",
  "พอใช้": "bg-yellow-100 text-yellow-800 border-yellow-200",
  "ต้องปรับปรุง": "bg-red-100 text-red-800 border-red-200",
  "ควรปรับปรุง": "bg-orange-100 text-orange-800 border-orange-200",
};

const HelpContent = (
  <>
    <HelpSection title="🏆 เกณฑ์นักกีฬาคืออะไร?">
      <p className="text-muted-foreground mb-3">
        เกณฑ์สำหรับนักกีฬาเป็นมาตรฐานการประเมินที่<strong>เข้มงวดกว่า</strong>นักเรียนทั่วไป 
        เพราะนักกีฬาได้รับการฝึกฝนอย่างต่อเนื่องและคาดหวังให้มีสมรรถภาพที่สูงกว่า
      </p>
      <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
        <p className="text-sm"><strong>ตัวอย่างความแตกต่าง:</strong></p>
        <div className="mt-2 space-y-1 text-sm text-muted-foreground">
          <p>• <strong>นักเรียนทั่วไป:</strong> BMI 20-25 = "ดีเยี่ยม"</p>
          <p>• <strong>นักกีฬา:</strong> BMI 20-23 = "ดีเยี่ยม" (ช่วงแคบกว่า)</p>
        </div>
      </div>
    </HelpSection>

    <HelpSection title="📝 วิธีแก้ไขเกณฑ์">
      <HelpSteps steps={[
        "เลือกประเภทการทดสอบที่ต้องการแก้ไข (BMI, ความยืดหยุ่น ฯลฯ)",
        "เลือกเพศ (ชาย/หญิง) - แต่ละเพศมีเกณฑ์แยกกัน",
        "คลิกที่แถวที่ต้องการแก้ไข",
        "ปรับค่า Min/Max ให้เหมาะสม",
        "กดปุ่ม 'บันทึกการเปลี่ยนแปลง'"
      ]} />
      <HelpWarning>
        ต้องบันทึกทุกครั้งก่อนเปลี่ยนหน้า ไม่เช่นนั้นข้อมูลจะหายไป!
      </HelpWarning>
    </HelpSection>

    <HelpSection title="🎯 หลักการกำหนดค่า">
      <HelpList items={[
        "ค่า Min/Max ต้องไม่ทับซ้อนกันระหว่างระดับ (ดีเยี่ยม, ดี, พอใช้)",
        "ระดับ 'ดีเยี่ยม' ควรมีค่าสูงสุด (เช่น BMI 20-23)",
        "ระดับ 'ต้องปรับปรุง' ควรมีค่าต่ำสุด",
        "เกณฑ์นักกีฬาควรเข้มงวดกว่านักเรียนทั่วไป 10-20%",
        "ใช้ข้อมูลจากสมาคมกีฬาหรือกรมพลศึกษาเป็นแนวทาง"
      ]} />
    </HelpSection>

    <HelpSection title="⚠️ ข้อควรระวัง">
      <HelpList items={[
        "การเปลี่ยนเกณฑ์จะมีผลกับการประเมินนักเรียนทันที",
        "ควรแจ้งนักกีฬาให้ทราบก่อนเปลี่ยนเกณฑ์",
        "เก็บภาพหน้าจอเกณฑ์เก่าไว้ก่อนแก้ไข",
        "ทดสอบกับนักเรียน 1-2 คนก่อนใช้จริงกับทุกคน"
      ]} />
    </HelpSection>

    <HelpSection title="💡 เคล็ดลับ">
      <HelpList items={[
        "ใช้ปุ่ม 'รีเซ็ต' เพื่อกลับไปค่าเริ่มต้น",
        "แก้ไขทีละเพศจะทำงานได้ง่ายกว่า",
        "ตรวจสอบว่าค่าไม่มีช่องว่าง (gap) ระหว่างระดับ",
        "ปรึกษาผู้เชี่ยวชาญก่อนกำหนดเกณฑ์ที่เข้มงวดมาก"
      ]} />
    </HelpSection>
  </>
);

export function AthleteStandardsManagement({ onBack }: AthleteStandardsManagementProps) {
  const [selectedTestType, setSelectedTestType] = useState<TestType>("bmi");
  const [selectedGender, setSelectedGender] = useState<"male" | "female">("male");
  const [standards, setStandards] = useState<StandardRow[]>(
    ATHLETE_STANDARDS.map((s, idx) => ({ ...s, id: idx })) as StandardRow[]
  );
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [helpDialogOpen, setHelpDialogOpen] = useState(false);

  const filteredStandards = standards.filter(
    (s) => s.testType === selectedTestType && s.gender === selectedGender
  );

  const handleEdit = (index: number) => {
    setEditingIndex(index);
  };

  const handleSave = () => {
    setEditingIndex(null);
    setHasChanges(true);
  };

  const handleReset = () => {
    if (confirm("คุณต้องการรีเซ็ตเกณฑ์กลับไปค่าเริ่มต้นใช่หรือไม่?")) {
      setStandards(
        ATHLETE_STANDARDS.map((s, idx) => ({ ...s, id: idx })) as StandardRow[]
      );
      setHasChanges(false);
      setEditingIndex(null);
    }
  };

  const handleValueChange = (index: number, field: "minValue" | "maxValue", value: string) => {
    const newStandards = [...standards];
    const actualIndex = standards.findIndex(
      (s, i) =>
        i === index &&
        s.testType === selectedTestType &&
        s.gender === selectedGender
    );
    
    if (actualIndex !== -1) {
      newStandards[actualIndex] = {
        ...newStandards[actualIndex],
        [field]: value === "" ? null : parseFloat(value),
      };
      setStandards(newStandards);
      setHasChanges(true);
    }
  };

  const saveToFile = () => {
    // In real implementation, this would call API to save to backend
    console.log("Saving athlete standards:", standards);
    alert("บันทึกเกณฑ์สำเร็จ! (ในการทำงานจริง จะบันทึกลงฐานข้อมูล)");
    setHasChanges(false);
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            กลับ
          </Button>
          <div className="flex items-center gap-3">
            <Trophy className="h-8 w-8 text-amber-600" />
            <div>
              <h1 className="text-3xl font-bold text-primary">จัดการเกณฑ์นักกีฬา</h1>
              <p className="text-sm text-muted">
                กำหนดมาตรฐานการประเมินสำหรับนักกีฬา (เข้มงวดกว่านักเรียนทั่วไป)
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setHelpDialogOpen(true)}
              className="shrink-0"
              title="คู่มือการใช้งาน"
            >
              <HelpCircle className="h-5 w-5 text-muted-foreground hover:text-primary" />
            </Button>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleReset} disabled={!hasChanges}>
            <RotateCcw className="mr-2 h-4 w-4" />
            รีเซ็ต
          </Button>
          <Button onClick={saveToFile} disabled={!hasChanges}>
            <Save className="mr-2 h-4 w-4" />
            บันทึกการเปลี่ยนแปลง
          </Button>
        </div>
      </div>

      {/* Warning if has unsaved changes */}
      {hasChanges && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="flex items-center gap-3 p-4">
            <AlertCircle className="h-5 w-5 text-amber-600" />
            <p className="text-sm text-amber-900">
              <strong>มีการเปลี่ยนแปลงที่ยังไม่บันทึก</strong> - อย่าลืมกดปุ่ม "บันทึกการเปลี่ยนแปลง"
            </p>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>เลือกประเภทการทดสอบและเพศ</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="test-type">ประเภทการทดสอบ</Label>
              <Select
                id="test-type"
                value={selectedTestType}
                onChange={(e) => setSelectedTestType(e.target.value as TestType)}
              >
                {Object.entries(TEST_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="gender">เพศ</Label>
              <Select
                id="gender"
                value={selectedGender}
                onChange={(e) => setSelectedGender(e.target.value as "male" | "female")}
              >
                <option value="male">ชาย</option>
                <option value="female">หญิง</option>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Standards Table */}
      <Card>
        <CardHeader>
          <CardTitle>
            เกณฑ์มาตรฐาน: {TEST_TYPE_LABELS[selectedTestType]} (
            {selectedGender === "male" ? "ชาย" : "หญิง"})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredStandards.length === 0 ? (
              <p className="text-center text-muted">ไม่พบเกณฑ์สำหรับการทดสอบนี้</p>
            ) : (
              <div className="space-y-3">
                {filteredStandards.map((standard, index) => {
                  const globalIndex = standards.findIndex(
                    (s) =>
                      s === standard
                  );
                  const isEditing = editingIndex === globalIndex;

                  return (
                    <div
                      key={`${standard.testType}-${standard.gender}-${index}`}
                      className={`rounded-lg border p-4 transition-colors ${
                        isEditing ? "border-primary bg-primary/5" : "border-border"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Badge className={CATEGORY_COLORS[standard.category] || ""}>
                            {standard.category}
                          </Badge>
                          <span className="text-sm text-muted">
                            อายุ {standard.ageMin}-{standard.ageMax} ปี
                          </span>
                        </div>
                        <Button
                          size="sm"
                          variant={isEditing ? "primary" : "outline"}
                          onClick={() => (isEditing ? handleSave() : handleEdit(globalIndex))}
                        >
                          {isEditing ? "บันทึก" : "แก้ไข"}
                        </Button>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
                        <div className="space-y-2">
                          <Label htmlFor={`min-${globalIndex}`}>ค่าต่ำสุด (Min)</Label>
                          {isEditing ? (
                            <Input
                              id={`min-${globalIndex}`}
                              type="number"
                              step="0.1"
                              value={standard.minValue ?? ""}
                              onChange={(e) =>
                                handleValueChange(globalIndex, "minValue", e.target.value)
                              }
                            />
                          ) : (
                            <div className="rounded-md border bg-muted px-3 py-2 text-sm">
                              {standard.minValue ?? "−"}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor={`max-${globalIndex}`}>ค่าสูงสุด (Max)</Label>
                          {isEditing ? (
                            <Input
                              id={`max-${globalIndex}`}
                              type="number"
                              step="0.1"
                              value={standard.maxValue ?? ""}
                              onChange={(e) =>
                                handleValueChange(globalIndex, "maxValue", e.target.value)
                              }
                            />
                          ) : (
                            <div className="rounded-md border bg-muted px-3 py-2 text-sm">
                              {standard.maxValue ?? "−"}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label>ประเภทการเปรียบเทียบ</Label>
                          <div className="rounded-md border bg-muted px-3 py-2 text-sm">
                            {standard.comparison === "range" ? "ช่วง (Range)" : "เกณฑ์ (Threshold)"}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <ControlledHelpDialog
        isOpen={helpDialogOpen}
        onClose={() => setHelpDialogOpen(false)}
        title="คู่มือจัดการเกณฑ์นักกีฬา"
        content={HelpContent}
      />
    </div>
  );
}
