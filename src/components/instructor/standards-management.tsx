"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, Save, X } from "lucide-react";
import { useSession } from "@/providers/session-provider";
import { api } from "@/lib/api";
import type {
  StandardPayload,
  StandardRow,
  TestType,
} from "@/lib/types";

interface StandardsManagementProps {
  onBack: () => void;
}

interface FilterState {
  testType: TestType | "all";
  gender: "male" | "female" | "all";
}

const TEST_TYPE_OPTIONS: Array<{ value: TestType; label: string }> = [
  { value: "bmi", label: "BMI" },
  { value: "sit_and_reach", label: "นั่งงอตัวเอื้อมไปข้างหน้า" },
  { value: "hand_grip", label: "แรงบีบมือ" },
  { value: "chair_stand", label: "ลุกนั่งเก้าอี้" },
  { value: "step_up", label: "ก้าวขึ้นลงแท่น" },
];

const EMPTY_STANDARD: StandardPayload = {
  testType: "bmi",
  gender: "male",
  ageMin: 6,
  ageMax: 18,
  category: "ดี",
  minValue: null,
  maxValue: null,
  comparison: "range",
};

export function StandardsManagement({ onBack }: StandardsManagementProps) {
  const { session } = useSession();
  const [standards, setStandards] = useState<StandardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterState>({ testType: "all", gender: "all" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<StandardPayload>(EMPTY_STANDARD);
  const [creating, setCreating] = useState(false);

  const loadStandards = useCallback(async () => {
    if (!session?.token) {
      setStandards([]);
      setError("กรุณาเข้าสู่ระบบเพื่อดึงข้อมูลเกณฑ์มาตรฐาน");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await api.listStandards(session.token);
      setStandards(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "ไม่สามารถโหลดเกณฑ์มาตรฐานได้";
      setError(message);
      setStandards([]);
    } finally {
      setLoading(false);
    }
  }, [session?.token]);

  useEffect(() => {
    void loadStandards();
  }, [loadStandards]);

  const filteredStandards = useMemo(() => {
    return standards.filter((standard) => {
      const matchesTest = filter.testType === "all" || standard.testType === filter.testType;
      const matchesGender = filter.gender === "all" || standard.gender === filter.gender;
      return matchesTest && matchesGender;
    });
  }, [standards, filter]);

  const startCreate = () => {
    setCreating(true);
    setEditingId(null);
    setFormData(EMPTY_STANDARD);
  };

  const startEdit = (standard: StandardRow) => {
    setCreating(false);
    setEditingId(standard.id);
    setFormData({
      id: standard.id,
      testType: standard.testType,
      gender: standard.gender,
      ageMin: standard.ageMin,
      ageMax: standard.ageMax,
      category: standard.category,
      minValue: standard.minValue,
      maxValue: standard.maxValue,
      comparison: standard.comparison,
    });
  };

  const cancelForm = () => {
    setCreating(false);
    setEditingId(null);
    setFormData(EMPTY_STANDARD);
  };

  const handleDelete = async (id: string) => {
    if (!session?.token) return;
    if (!confirm("ยืนยันการลบเกณฑ์มาตรฐานนี้หรือไม่?")) return;

    try {
      await api.deleteStandard(session.token, id);
      await loadStandards();
    } catch (err) {
      const message = err instanceof Error ? err.message : "ไม่สามารถลบเกณฑ์มาตรฐานได้";
      alert(message);
    }
  };

  const handleSubmit = async () => {
    if (!session?.token) {
      alert("กรุณาเข้าสู่ระบบก่อนบันทึกเกณฑ์มาตรฐาน");
      return;
    }

    if (!formData.category.trim()) {
      alert("กรุณาระบุชื่อประเภทผลการประเมิน");
      return;
    }

    try {
      if (creating) {
        await api.createStandard(session.token, formData);
      } else if (editingId) {
        await api.updateStandard(session.token, { ...formData, id: editingId });
      }
      cancelForm();
      await loadStandards();
    } catch (err) {
      const message = err instanceof Error ? err.message : "ไม่สามารถบันทึกเกณฑ์มาตรฐานได้";
      alert(message);
    }
  };

  const renderForm = () => (
    <Card className="border-accent">
      <CardHeader>
        <CardTitle className="text-lg">
          {creating ? "เพิ่มเกณฑ์มาตรฐานใหม่" : "แก้ไขเกณฑ์มาตรฐาน"}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">ประเภทการทดสอบ</label>
            <Select
              value={formData.testType}
              onChange={(event) =>
                setFormData((prev) => ({ ...prev, testType: event.target.value as TestType }))
              }
            >
              {TEST_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">เพศ</label>
            <Select
              value={formData.gender}
              onChange={(event) =>
                setFormData((prev) => ({ ...prev, gender: event.target.value as "male" | "female" }))
              }
            >
              <option value="male">ชาย</option>
              <option value="female">หญิง</option>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">อายุต่ำสุด</label>
            <Input
              type="number"
              value={formData.ageMin}
              onChange={(event) =>
                setFormData((prev) => ({ ...prev, ageMin: Number(event.target.value) }))
              }
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">อายุสูงสุด</label>
            <Input
              type="number"
              value={formData.ageMax}
              onChange={(event) =>
                setFormData((prev) => ({ ...prev, ageMax: Number(event.target.value) }))
              }
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">หมวดหมู่ผลการประเมิน</label>
            <Input
              value={formData.category}
              onChange={(event) => setFormData((prev) => ({ ...prev, category: event.target.value }))}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">รูปแบบการเปรียบเทียบ</label>
            <Select
              value={formData.comparison}
              onChange={(event) =>
                setFormData((prev) => ({
                  ...prev,
                  comparison: event.target.value as "range" | "threshold",
                }))
              }
            >
              <option value="range">อยู่ระหว่างค่า Min - Max</option>
              <option value="threshold">มากกว่าหรือน้อยกว่าค่าที่กำหนด</option>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">ค่าต่ำสุด (Min)</label>
            <Input
              type="number"
              value={formData.minValue ?? ""}
              onChange={(event) =>
                setFormData((prev) => ({
                  ...prev,
                  minValue: event.target.value === "" ? null : Number(event.target.value),
                }))
              }
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">ค่าสูงสุด (Max)</label>
            <Input
              type="number"
              value={formData.maxValue ?? ""}
              onChange={(event) =>
                setFormData((prev) => ({
                  ...prev,
                  maxValue: event.target.value === "" ? null : Number(event.target.value),
                }))
              }
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={cancelForm}>
            <X className="mr-2 h-4 w-4" />
            ยกเลิก
          </Button>
          <Button onClick={handleSubmit}>
            <Save className="mr-2 h-4 w-4" />
            บันทึก
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="text-gray-600">กำลังโหลดเกณฑ์มาตรฐาน...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <Button variant="ghost" onClick={onBack} className="mb-2">
            ← กลับ
          </Button>
          <h1 className="text-3xl font-bold text-gray-900">จัดการเกณฑ์มาตรฐาน</h1>
          <p className="text-sm text-muted">
            เพิ่ม แก้ไข และลบเกณฑ์มาตรฐานสำหรับการประเมินผลการทดสอบ
          </p>
        </div>
        <Button onClick={startCreate}>
          <Plus className="mr-2 h-4 w-4" /> เพิ่มเกณฑ์มาตรฐาน
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">ตัวกรอง</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">ประเภทการทดสอบ</label>
            <Select
              value={filter.testType}
              onChange={(event) =>
                setFilter((prev) => ({ ...prev, testType: event.target.value as FilterState["testType"] }))
              }
            >
              <option value="all">ทั้งหมด</option>
              {TEST_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">เพศ</label>
            <Select
              value={filter.gender}
              onChange={(event) =>
                setFilter((prev) => ({ ...prev, gender: event.target.value as FilterState["gender"] }))
              }
            >
              <option value="all">ทั้งหมด</option>
              <option value="male">ชาย</option>
              <option value="female">หญิง</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {creating || editingId ? renderForm() : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">รายการเกณฑ์มาตรฐาน</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {filteredStandards.length === 0 ? (
            <div className="py-10 text-center text-muted">ยังไม่มีเกณฑ์ที่ตรงกับตัวกรอง</div>
          ) : (
            <table className="min-w-full divide-y divide-border text-sm">
              <thead className="bg-surface">
                <tr>
                  <th className="px-4 py-3 text-left">การทดสอบ</th>
                  <th className="px-4 py-3 text-left">เพศ</th>
                  <th className="px-4 py-3 text-left">ช่วงอายุ</th>
                  <th className="px-4 py-3 text-left">หมวดหมู่</th>
                  <th className="px-4 py-3 text-left">ค่า Min</th>
                  <th className="px-4 py-3 text-left">ค่า Max</th>
                  <th className="px-4 py-3 text-left">รูปแบบ</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredStandards.map((standard) => (
                  <tr key={standard.id}>
                    <td className="px-4 py-3">{TEST_TYPE_OPTIONS.find((option) => option.value === standard.testType)?.label ?? standard.testType}</td>
                    <td className="px-4 py-3">{standard.gender === "male" ? "ชาย" : "หญิง"}</td>
                    <td className="px-4 py-3">
                      {standard.ageMin} - {standard.ageMax}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary">{standard.category}</Badge>
                    </td>
                    <td className="px-4 py-3">{standard.minValue ?? "-"}</td>
                    <td className="px-4 py-3">{standard.maxValue ?? "-"}</td>
                    <td className="px-4 py-3">{standard.comparison === "range" ? "ช่วงค่า" : "ค่าอ้างอิง"}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="secondary" size="sm" onClick={() => startEdit(standard)}>
                          <Edit className="mr-1 h-4 w-4" /> แก้ไข
                        </Button>
                        <Button variant="destructive" size="sm" onClick={() => handleDelete(standard.id)}>
                          <Trash2 className="mr-1 h-4 w-4" /> ลบ
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

