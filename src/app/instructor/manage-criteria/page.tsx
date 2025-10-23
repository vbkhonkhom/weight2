"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { Plus, Pencil, Trash2, Filter } from "lucide-react";

interface FitnessCriteria {
  id: string;
  sportType: string;
  gender: "male" | "female";
  ageMin: number;
  ageMax: number;
  testType: string;
  excellent: string;
  good: string;
  fair: string;
  poor: string;
  unit: string;
  createdAt: string;
}

interface CriteriaFormData {
  sportType: string;
  gender: "male" | "female";
  ageMin: number;
  ageMax: number;
  testType: string;
  excellent: string;
  good: string;
  fair: string;
  poor: string;
  unit: string;
}

export default function ManageCriteriaPage() {
  const [criteria, setCriteria] = useState<FitnessCriteria[]>([
    {
      id: "1",
      sportType: "ฟุตบอล",
      gender: "male",
      ageMin: 18,
      ageMax: 25,
      testType: "VO2 Max",
      excellent: "> 55",
      good: "50-55",
      fair: "45-50",
      poor: "< 45",
      unit: "ml/kg/min",
      createdAt: new Date().toISOString(),
    },
    {
      id: "2",
      sportType: "วอลเลย์บอล",
      gender: "female",
      ageMin: 18,
      ageMax: 25,
      testType: "Vertical Jump",
      excellent: "> 50",
      good: "45-50",
      fair: "40-45",
      poor: "< 40",
      unit: "cm",
      createdAt: new Date().toISOString(),
    },
  ]);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCriteria, setEditingCriteria] = useState<FitnessCriteria | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [filterSport, setFilterSport] = useState<string>("all");
  const [filterGender, setFilterGender] = useState<string>("all");

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<CriteriaFormData>();

  const openAddDialog = () => {
    setEditingCriteria(null);
    reset();
    setIsDialogOpen(true);
  };

  const openEditDialog = (criteria: FitnessCriteria) => {
    setEditingCriteria(criteria);
    setValue("sportType", criteria.sportType);
    setValue("gender", criteria.gender);
    setValue("ageMin", criteria.ageMin);
    setValue("ageMax", criteria.ageMax);
    setValue("testType", criteria.testType);
    setValue("excellent", criteria.excellent);
    setValue("good", criteria.good);
    setValue("fair", criteria.fair);
    setValue("poor", criteria.poor);
    setValue("unit", criteria.unit);
    setIsDialogOpen(true);
  };

  const onSubmit = (data: CriteriaFormData) => {
    if (editingCriteria) {
      // Update existing criteria
      setCriteria(
        criteria.map((c) =>
          c.id === editingCriteria.id
            ? { ...c, ...data }
            : c
        )
      );
    } else {
      // Add new criteria
      const newCriteria: FitnessCriteria = {
        id: Date.now().toString(),
        ...data,
        createdAt: new Date().toISOString(),
      };
      setCriteria([...criteria, newCriteria]);
    }

    setIsDialogOpen(false);
    reset();
  };

  const handleDelete = (id: string) => {
    setCriteria(criteria.filter((c) => c.id !== id));
    setDeleteConfirmId(null);
  };

  const filteredCriteria = criteria.filter((c) => {
    if (filterSport !== "all" && c.sportType !== filterSport) return false;
    if (filterGender !== "all" && c.gender !== filterGender) return false;
    return true;
  });

  const uniqueSports = Array.from(new Set(criteria.map((c) => c.sportType)));

  return (
    <AppShell
      title="จัดการเกณฑ์สมรรถภาพ"
      description="กำหนดเกณฑ์การประเมินสมรรถภาพสำหรับแต่ละประเภทกีฬา"
      actions={
        <Button onClick={openAddDialog}>
          <Plus className="w-4 h-4 mr-2" />
          เพิ่มเกณฑ์
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Filters */}
        <Card className="p-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium">กรอง:</span>
            </div>
            <Select
              value={filterSport}
              onChange={(e) => setFilterSport(e.target.value)}
            >
              <option value="all">กีฬาทั้งหมด</option>
              {uniqueSports.map((sport) => (
                <option key={sport} value={sport}>
                  {sport}
                </option>
              ))}
            </Select>
            <Select
              value={filterGender}
              onChange={(e) => setFilterGender(e.target.value)}
            >
              <option value="all">เพศทั้งหมด</option>
              <option value="male">ชาย</option>
              <option value="female">หญิง</option>
            </Select>
          </div>
        </Card>

        {/* Criteria List */}
        <div className="space-y-4">
          {filteredCriteria.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">ไม่พบเกณฑ์ที่ตรงกับตัวกรอง</p>
            </Card>
          ) : (
            filteredCriteria.map((c) => (
              <Card key={c.id} className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="space-y-1">
                    <h3 className="text-lg font-semibold">{c.testType}</h3>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span className="px-2 py-0.5 bg-primary/10 text-primary rounded">
                        {c.sportType}
                      </span>
                      <span>
                        {c.gender === "male" ? "ชาย" : "หญิง"}
                      </span>
                      <span>•</span>
                      <span>อายุ {c.ageMin}-{c.ageMax} ปี</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDialog(c)}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDeleteConfirmId(c.id)}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground font-medium">ดีเยี่ยม</p>
                    <p className="text-sm font-semibold text-green-600">
                      {c.excellent} {c.unit}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground font-medium">ดี</p>
                    <p className="text-sm font-semibold text-blue-600">
                      {c.good} {c.unit}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground font-medium">พอใช้</p>
                    <p className="text-sm font-semibold text-yellow-600">
                      {c.fair} {c.unit}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground font-medium">ควรปรับปรุง</p>
                    <p className="text-sm font-semibold text-red-600">
                      {c.poor} {c.unit}
                    </p>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>

        {/* Add/Edit Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingCriteria ? "แก้ไขเกณฑ์" : "เพิ่มเกณฑ์"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="sportType">ประเภทกีฬา</Label>
                  <Input
                    id="sportType"
                    {...register("sportType", { required: "กรุณาเลือกประเภทกีฬา" })}
                    placeholder="เช่น ฟุตบอล"
                  />
                  {errors.sportType && (
                    <p className="text-sm text-red-500">{errors.sportType.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="gender">เพศ</Label>
                  <Select
                    id="gender"
                    {...register("gender", { required: "กรุณาเลือกเพศ" })}
                  >
                    <option value="">เลือกเพศ</option>
                    <option value="male">ชาย</option>
                    <option value="female">หญิง</option>
                  </Select>
                  {errors.gender && (
                    <p className="text-sm text-red-500">{errors.gender.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="ageMin">อายุขั้นต่ำ</Label>
                  <Input
                    id="ageMin"
                    type="number"
                    {...register("ageMin", {
                      required: "กรุณากรอกอายุขั้นต่ำ",
                      valueAsNumber: true,
                    })}
                  />
                  {errors.ageMin && (
                    <p className="text-sm text-red-500">{errors.ageMin.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="ageMax">อายุสูงสุด</Label>
                  <Input
                    id="ageMax"
                    type="number"
                    {...register("ageMax", {
                      required: "กรุณากรอกอายุสูงสุด",
                      valueAsNumber: true,
                    })}
                  />
                  {errors.ageMax && (
                    <p className="text-sm text-red-500">{errors.ageMax.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="testType">ประเภทการทดสอบ</Label>
                <Input
                  id="testType"
                  {...register("testType", { required: "กรุณากรอกประเภทการทดสอบ" })}
                  placeholder="เช่น VO2 Max, Vertical Jump"
                />
                {errors.testType && (
                  <p className="text-sm text-red-500">{errors.testType.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="unit">หน่วย</Label>
                <Input
                  id="unit"
                  {...register("unit", { required: "กรุณากรอกหน่วย" })}
                  placeholder="เช่น ml/kg/min, cm, sec"
                />
                {errors.unit && (
                  <p className="text-sm text-red-500">{errors.unit.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="excellent">ดีเยี่ยม</Label>
                  <Input
                    id="excellent"
                    {...register("excellent", { required: "กรุณากรอกเกณฑ์" })}
                    placeholder="เช่น > 55"
                  />
                  {errors.excellent && (
                    <p className="text-sm text-red-500">{errors.excellent.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="good">ดี</Label>
                  <Input
                    id="good"
                    {...register("good", { required: "กรุณากรอกเกณฑ์" })}
                    placeholder="เช่น 50-55"
                  />
                  {errors.good && (
                    <p className="text-sm text-red-500">{errors.good.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fair">พอใช้</Label>
                  <Input
                    id="fair"
                    {...register("fair", { required: "กรุณากรอกเกณฑ์" })}
                    placeholder="เช่น 45-50"
                  />
                  {errors.fair && (
                    <p className="text-sm text-red-500">{errors.fair.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="poor">ควรปรับปรุง</Label>
                  <Input
                    id="poor"
                    {...register("poor", { required: "กรุณากรอกเกณฑ์" })}
                    placeholder="เช่น < 45"
                  />
                  {errors.poor && (
                    <p className="text-sm text-red-500">{errors.poor.message}</p>
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                >
                  ยกเลิก
                </Button>
                <Button type="submit">
                  {editingCriteria ? "บันทึก" : "เพิ่ม"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog
          open={deleteConfirmId !== null}
          onOpenChange={(open) => !open && setDeleteConfirmId(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>ยืนยันการลบ</DialogTitle>
            </DialogHeader>
            <p className="text-muted-foreground">
              คุณต้องการลบเกณฑ์นี้ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteConfirmId(null)}>
                ยกเลิก
              </Button>
              <Button
                variant="destructive"
                onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)}
              >
                ลบ
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppShell>
  );
}
