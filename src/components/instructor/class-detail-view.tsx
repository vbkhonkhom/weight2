"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { StudentAccessGuide } from "./student-access-guide";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Download,
  Trophy,
  TrendingDown,
  Upload,
  Users,
  Pencil,
  Trash2,
  UserPlus,
  HelpCircle,
  Info,
  Search,
  X,
  ChevronDown,
} from "lucide-react";
import { useSession } from "@/providers/session-provider";
import { useGlobalLoading } from "@/providers/loading-provider";
import { useToast } from "@/providers/toast-provider";
import { api } from "@/lib/api";
import { AddStudentDialog } from "./add-student-dialog";
import { downloadRawCsv } from "@/lib/utils";
import type { ClassStudent, PerformanceLevel as ApiPerformanceLevel, TestResult, TestType } from "@/lib/types";

/* ---------- Props / Types ---------- */
interface ClassDetailViewProps {
  classId: string;
  className: string;
  classCode: string;
  onBack: () => void;
  onImportStudents?: (classId: string) => void;
}

type SortField =
  | "name"
  | "age"
  | "bmi"
  | "bodyFat"
  | "muscleMass"
  | "overallScore"
  | "lastTest";

interface SortConfig {
  field: SortField;
  direction: "asc" | "desc";
}

const performanceLevels: Record<ApiPerformanceLevel, { label: string; color: string }> = {
  excellent: { label: "ดีเยี่ยม", color: "bg-green-500" },
  good: { label: "ดี", color: "bg-blue-500" },
  average: { label: "ปานกลาง", color: "bg-yellow-500" },
  needs_improvement: { label: "ต้องพัฒนา", color: "bg-red-500" },
};

/* ---------- Main Component ---------- */
export function ClassDetailView({
  classId,
  className,
  classCode,
  onBack,
  onImportStudents,
}: ClassDetailViewProps) {
  const { session } = useSession();
  const { showLoading, hideLoading } = useGlobalLoading();
  const { success, error } = useToast();

  /* ---------- State ---------- */
  const [students, setStudents] = useState<ClassStudent[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<ClassStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"fitness" | "measurements">("fitness");
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    field: "name",
    direction: "asc",
  });

  // Filter states
  const [nameFilter, setNameFilter] = useState("");
  const [performanceFilter, setPerformanceFilter] = useState<ApiPerformanceLevel | "all">("all");

  // Add/Edit student states
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingStudent, setEditingStudent] = useState<ClassStudent | null>(null);
  const [studentForm, setStudentForm] = useState({
    fullName: "",
    email: "",
    gender: "male" as "male" | "female",
    birthdate: "",
  });

  // Delete student states
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deletingStudent, setDeletingStudent] = useState<ClassStudent | null>(null);

  /* ---------- Data Fetching ---------- */
  const fetchStudents = useCallback(async () => {
    if (!session?.token) return;
    
    try {
      setLoading(true);
      const data = await api.getClassStudents(session.token, classId);
      setStudents(data.students);
    } catch (err) {
      console.error("Error fetching students:", err);
      error("ไม่สามารถโหลดรายชื่อนักเรียนได้");
    } finally {
      setLoading(false);
    }
  }, [session?.token, classId, error]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  /* ---------- Filtering & Sorting ---------- */
  const sortedAndFilteredStudents = useMemo(() => {
    let filtered = students.filter((student) => {
      const matchesName = student.fullName.toLowerCase().includes(nameFilter.toLowerCase());
      const matchesPerformance =
        performanceFilter === "all" || student.performanceLevel === performanceFilter;
      return matchesName && matchesPerformance;
    });

    // Sort
    filtered.sort((a, b) => {
      const { field, direction } = sortConfig;
      let aValue: any = null;
      let bValue: any = null;

      switch (field) {
        case "name":
          aValue = a.fullName;
          bValue = b.fullName;
          break;
        case "age":
          aValue = a.age || 0;
          bValue = b.age || 0;
          break;
        case "bmi":
          aValue = a.latestBMI || 0;
          bValue = b.latestBMI || 0;
          break;
        case "bodyFat":
          aValue = a.testResults?.bodyFat || 0;
          bValue = b.testResults?.bodyFat || 0;
          break;
        case "muscleMass":
          aValue = a.testResults?.muscleMass || 0;
          bValue = b.testResults?.muscleMass || 0;
          break;
        case "overallScore":
          aValue = a.testResults?.overallScore || 0;
          bValue = b.testResults?.overallScore || 0;
          break;
        case "lastTest":
          aValue = a.testResults?.lastTestDate ? new Date(a.testResults.lastTestDate).getTime() : 0;
          bValue = b.testResults?.lastTestDate ? new Date(b.testResults.lastTestDate).getTime() : 0;
          break;
        default:
          return 0;
      }

      if (typeof aValue === "string") {
        return direction === "asc" 
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }

      return direction === "asc" ? aValue - bValue : bValue - aValue;
    });

    return filtered;
  }, [students, nameFilter, performanceFilter, sortConfig]);

  useEffect(() => {
    setFilteredStudents(sortedAndFilteredStudents);
  }, [sortedAndFilteredStudents]);

  /* ---------- Sort Handler ---------- */
  const handleSort = useCallback((field: SortField) => {
    setSortConfig((prev) => ({
      field,
      direction: prev.field === field && prev.direction === "asc" ? "desc" : "asc",
    }));
  }, []);

  /* ---------- Export Functions (CSV parity with reports) ---------- */
  const exportToCSV = useCallback(async () => {
    if (!session?.token) return;
    try {
      showLoading("กำลังเตรียมไฟล์ CSV...");
      // ใช้รูปแบบเดียวกับหน้า Reports > exportToGroupCsv
      const rosterResp = await api.getInstructorDashboard(session.token, classId);
      const roster = rosterResp.roster ?? [];

      // Map label -> testType
      const METRIC_MAP: Record<string, TestType> = {
        "Muscular Strength": "hand_grip",
        "Muscular Endurance": "chair_stand",
        "Flexibility": "sit_and_reach",
        "%Fat": "bmi", // ใช้ BMI แทน Fat ตามที่ตกลงในหน้า report
        "Cardio - Respiatory Endurance": "step_up",
      } as const;

      const getNumeric = (res?: TestResult) => {
        if (!res) return undefined;
        const v = typeof res.derivedValue === "number" ? res.derivedValue : res.value;
        return Number.isFinite(v) ? Number(v) : undefined;
      };
      const getEval = (res?: TestResult) => res?.evaluation ?? "";

      // คำนวนค่าเฉลี่ยกลุ่ม (สำหรับหัวรายงานส่วนบน)
      const averages: Record<string, number | undefined> = {};
      Object.entries(METRIC_MAP).forEach(([label, test]) => {
        const values: number[] = [];
        roster.forEach((u) => {
          const res = u.latestResults?.[test];
          const num = getNumeric(res as any);
          if (typeof num === "number") values.push(num);
        });
        if (values.length) {
          averages[label] = Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
        } else {
          averages[label] = undefined;
        }
      });

      // อายุเฉลี่ย
      const ages = roster
        .map((u) => u.birthdate)
        .filter(Boolean)
        .map((d) => {
          const bd = new Date(String(d));
          const now = new Date();
          let age = now.getFullYear() - bd.getFullYear();
          const m = now.getMonth() - bd.getMonth();
          if (m < 0 || (m === 0 && now.getDate() < bd.getDate())) age--;
          return age;
        });
      const avgAge = ages.length ? Math.round((ages.reduce((a, b) => a + b, 0) / ages.length) * 10) / 10 : undefined;

      // จัดอันดับเด่น/ต้องดูแลจาก evaluation รวม
      const scoreEval = (e: string) => {
        if (!e) return 0;
        if (/(ดีมาก|excellent)/i.test(e)) return 4;
        if (/(ดี|good)/i.test(e)) return 3;
        if (/(ปานกลาง|average)/i.test(e)) return 2;
        if (/(ต้องพัฒนา|needs)/i.test(e)) return 1;
        return 0;
      };
      const rank = roster.map((u) => {
        const tests = Object.values(u.latestResults ?? {}) as TestResult[];
        const sum = tests.reduce((s, r) => s + scoreEval(r?.evaluation ?? ""), 0);
        return { id: u.id, name: u.fullName, sum };
      });
      const best = rank.slice().sort((a, b) => b.sum - a.sum)[0]?.name ?? "-";
      const worst = rank.slice().sort((a, b) => a.sum - b.sum)[0]?.name ?? "-";

      const classTitle = className || "";
      const lines: string[][] = [];
      const fmt = (n?: number) => (typeof n === "number" && Number.isFinite(n) ? n.toFixed(1) : "-");

      lines.push([`=== สรุปสถิติกลุ่มเรียน ${classTitle} ===`]);
      lines.push([]);
      lines.push(["ข้อมูลเฉลี่ย", "ค่า"]);
      lines.push(["Muscular Strength", fmt(averages["Muscular Strength"]) ]);
      lines.push(["Muscular Endurance", fmt(averages["Muscular Endurance"]) ]);
      lines.push(["Flexibility", fmt(averages["Flexibility"]) ]);
      lines.push(["%Fat", fmt(averages["%Fat"]) ]);
      lines.push(["Cardio - Respiatory Endurance", fmt(averages["Cardio - Respiatory Endurance"]) ]);
      lines.push(["อายุเฉลี่ย", (typeof avgAge === "number" && Number.isFinite(avgAge)) ? Math.round(avgAge).toString() : "-"]);
      lines.push(["จำนวนนักเรียนทั้งหมด", String(roster.length)]);
      lines.push(["นักเรียนที่มีผลงานโดดเด่น", best]);
      lines.push(["นักเรียนที่ต้องดูแลเพิ่มเติม", worst]);
      lines.push([]);

      // แถวหัวข้อกลุ่มใหญ่
      lines.push([
        "ข้อมูลผู้ประเมิน",
        "",
        "",
        "",
        "สมรรถภาพทางกาย",
        ...Array(9).fill(""),
        "สัดส่วนร่างกาย",
        ...Array(19).fill(""),
        "ระดับผลงาน",
        "วันที่ทดสอบล่าสุด",
      ]);

      const header = [
        "ชื่อ-สกุล",
        "อีเมล",
        "อายุ",
        "เพศ",
        "Muscular Strength",
        "ผลการประเมิน",
        "Muscular Endurance",
        "ผลการประเมิน",
        "Flexibility",
        "ผลการประเมิน",
        "%Fat",
        "ผลการประเมิน",
        "Cardio - Respiatory Endurance",
        "ผลการประเมิน",
        "น้ำหนัก",
        "ส่วนสูง",
        "ชีพจร",
        "รอบคอ",
        "หัวไหล่ขวา",
        "หัวไหล่ซ้าย",
        "แขนท่อนบน(ด้านขวา)",
        "แขนท่อนบน(ด้านซ้าย)",
        "ข้อมือ(ด้านขวา)",
        "ข้อมือ(ด้านซ้าย)",
        "รอบอก",
        "หน้าท้อง",
        "รอบเอว",
        "รอบสะโพก",
        "ต้นขา(ด้านขวา)",
        "ต้นขา(ด้านซ้าย)",
        "น่อง(ด้านขวา)",
        "น่อง(ด้านซ้าย)",
        "ข้อเท้า(ด้านขวา)",
        "ข้อเท้า(ด้านซ้าย)",
        "ระดับผลงาน",
        "วันที่ทดสอบล่าสุด",
      ];
      lines.push(header);

      const genderTh = (g?: string) => (g === "male" ? "ชาย" : g === "female" ? "หญิง" : "");

      // ดึงสัดส่วนร่างกายล่าสุดของแต่ละคน
      const measurementList = await Promise.all(
        roster.map(async (u) => {
          try {
            const m = await api.getUserBodyMeasurements(session.token!, u.id);
            const before = m.before?.recordedAt ? new Date(m.before.recordedAt) : null;
            const after = m.after?.recordedAt ? new Date(m.after.recordedAt) : null;
            let latest = null as (typeof m.before) | null;
            if (before && after) {
              latest = after.getTime() >= before.getTime() ? (m.after as typeof m.before) : (m.before as typeof m.before);
            } else if (after) {
              latest = m.after as typeof m.before;
            } else if (before) {
              latest = m.before as typeof m.before;
            }
            return { userId: u.id, latest };
          } catch {
            return { userId: u.id, latest: null as any };
          }
        }),
      );
      const measurementMap = new Map<string, any>(measurementList.map((x) => [x.userId, x.latest]));

      roster.forEach((u) => {
        const strength = (u.latestResults as any)?.hand_grip as TestResult | undefined;
        const endurance = (u.latestResults as any)?.chair_stand as TestResult | undefined;
        const flex = (u.latestResults as any)?.sit_and_reach as TestResult | undefined;
        const cardio = (u.latestResults as any)?.step_up as TestResult | undefined;
        const bmi = (u.latestResults as any)?.bmi as TestResult | undefined;

        const bodyFat = getNumeric(bmi);

        const latestDate = (() => {
          const all = Object.values(u.latestResults ?? {}) as TestResult[];
          const dt = all
            .map((r) => new Date(r.recordedAt))
            .filter((d) => !Number.isNaN(d.getTime()))
            .sort((a, b) => b.getTime() - a.getTime())[0];
          if (!dt) return "-";
          try {
            return dt.toLocaleDateString("th-TH", { day: "2-digit", month: "2-digit", year: "numeric" });
          } catch {
            return dt.toISOString().split("T")[0];
          }
        })();

        const mv: any = measurementMap.get(u.id) ?? {};
        const row = [
          u.fullName ?? "",
          u.email ?? "",
          (u.birthdate
            ? (() => {
                const bd = new Date(String(u.birthdate));
                const now = new Date();
                let age = now.getFullYear() - bd.getFullYear();
                const m = now.getMonth() - bd.getMonth();
                if (m < 0 || (m === 0 && now.getDate() < bd.getDate())) age--;
                return String(age);
              })()
            : ""),
          genderTh(u.gender),
          fmt(getNumeric(strength as any)),
          getEval(strength),
          fmt(getNumeric(endurance as any)),
          getEval(endurance),
          fmt(getNumeric(flex as any)),
          getEval(flex),
          fmt(bodyFat as number),
          "",
          fmt(getNumeric(cardio as any)),
          getEval(cardio),
          (mv?.weight ?? "").toString(),
          (mv?.height ?? "").toString(),
          (mv?.pulse ?? "").toString(),
          (mv?.neck ?? "").toString(),
          (mv?.shoulderRight ?? "").toString(),
          (mv?.shoulderLeft ?? "").toString(),
          (mv?.upperArmRight ?? "").toString(),
          (mv?.upperArmLeft ?? "").toString(),
          (mv?.wristRight ?? "").toString(),
          (mv?.wristLeft ?? "").toString(),
          (mv?.chest ?? "").toString(),
          (mv?.abdomen ?? "").toString(),
          (mv?.waist ?? "").toString(),
          (mv?.hip ?? "").toString(),
          (mv?.thighRight ?? "").toString(),
          (mv?.thighLeft ?? "").toString(),
          (mv?.calfRight ?? "").toString(),
          (mv?.calfLeft ?? "").toString(),
          (mv?.ankleRight ?? "").toString(),
          (mv?.ankleLeft ?? "").toString(),
          (() => {
            const all = Object.values(u.latestResults ?? {}) as TestResult[];
            const score = all.reduce((s, r) => s + scoreEval(r?.evaluation ?? ""), 0);
            if (score >= 12) return "ดีมาก";
            if (score >= 9) return "ดี";
            if (score >= 6) return "ปานกลาง";
            return "ต้องพัฒนา";
          })(),
          latestDate,
        ];
        lines.push(row);
      });

      downloadRawCsv(lines, `รายงานนักเรียน_${classTitle}.csv`);
      success("ส่งออกข้อมูลเรียบร้อยแล้ว");
    } catch (e) {
      console.error(e);
      error("เกิดข้อผิดพลาดระหว่างสร้างไฟล์ CSV");
    } finally {
      hideLoading();
    }
  }, [session?.token, classId, className, showLoading, hideLoading, success, error]);

  /* ---------- Student Management ---------- */
  const handleAddStudent = useCallback(() => {
    setShowAddDialog(true);
  }, []);

  const handleEditStudent = useCallback((student: ClassStudent) => {
    setEditingStudent(student);
    setStudentForm({
      fullName: student.fullName,
      email: student.email || "",
      gender: student.gender,
      birthdate: "",
    });
    setShowEditDialog(true);
  }, []);

  const handleDeleteStudent = useCallback((student: ClassStudent) => {
    setDeletingStudent(student);
    setShowDeleteDialog(true);
  }, []);



  const submitEditStudent = useCallback(async () => {
    if (!session?.token || !editingStudent || !studentForm.fullName.trim() || !studentForm.email.trim()) {
      error("กรุณากรอกข้อมูลให้ครบถ้วน");
      return;
    }

    try {
      showLoading("กำลังอัปเดตข้อมูล...");
      await api.updateStudent(session.token, {
        studentId: editingStudent.id,
        fullName: studentForm.fullName.trim(),
        email: studentForm.email.trim(),
        gender: studentForm.gender,
        birthdate: studentForm.birthdate,
      });
      
      success("อัปเดตข้อมูลเรียบร้อยแล้ว");
      setShowEditDialog(false);
      setEditingStudent(null);
      await fetchStudents();
    } catch (err) {
      console.error("Error updating student:", err);
      error("ไม่สามารถอัปเดตข้อมูลได้");
    } finally {
      hideLoading();
    }
  }, [session?.token, editingStudent, studentForm, showLoading, hideLoading, success, error, fetchStudents]);

  const submitDeleteStudent = useCallback(async () => {
    if (!session?.token || !deletingStudent) return;

    try {
      showLoading("กำลังลบนักเรียน...");
      await api.deleteStudent(session.token, deletingStudent.id);
      
      success("ลบนักเรียนเรียบร้อยแล้ว");
      setShowDeleteDialog(false);
      setDeletingStudent(null);
      await fetchStudents();
    } catch (err) {
      console.error("Error deleting student:", err);
      error("ไม่สามารถลบนักเรียนได้");
    } finally {
      hideLoading();
    }
  }, [session?.token, deletingStudent, showLoading, hideLoading, success, error, fetchStudents]);

  /* ---------- Statistics ---------- */
  const statistics = useMemo(() => {
    if (students.length === 0) return null;

    const totalStudents = students.length;
    const testedStudents = students.filter(s => s.testResults?.lastTestDate).length;
    const avgBMI = students
      .filter(s => s.latestBMI)
      .reduce((sum, s) => sum + (s.latestBMI || 0), 0) / 
      students.filter(s => s.latestBMI).length;

    const performanceDistribution = Object.values(PerformanceLevel).reduce((acc, level) => {
      acc[level] = students.filter(s => s.performanceLevel === level).length;
      return acc;
    }, {} as Record<PerformanceLevel, number>);

    return {
      totalStudents,
      testedStudents,
      testingRate: (testedStudents / totalStudents) * 100,
      avgBMI: isNaN(avgBMI) ? 0 : avgBMI,
      performanceDistribution,
    };
  }, [students]);

  /* ---------- Render ---------- */
  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-muted">กำลังโหลดข้อมูล...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Button variant="ghost" size="sm" onClick={onBack}>
              ← กลับ
            </Button>
          </div>
          <h1 className="text-2xl font-bold">{className}</h1>
          <p className="text-muted">รหัสห้อง: {classCode}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            onClick={handleAddStudent}
            className="flex items-center gap-2"
            title="เพิ่มนักเรียนใหม่ (Ctrl+N)"
          >
            <UserPlus className="h-4 w-4" />
            เพิ่มนักเรียน
          </Button>
          
          {/* View mode toggle */}
          <div className="flex items-center rounded-lg border border-border overflow-hidden">
            <button
              type="button"
              className={`px-3 py-1 text-sm ${viewMode === "fitness" ? "bg-accent/10 text-accent" : "text-muted"}`}
              onClick={() => setViewMode("fitness")}
            >
              สมรรถภาพ
            </button>
            <button
              type="button"
              className={`px-3 py-1 text-sm border-l border-border ${viewMode === "measurements" ? "bg-accent/10 text-accent" : "text-muted"}`}
              onClick={() => setViewMode("measurements")}
            >
              สัดส่วน
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={exportToCSV}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            ส่งออก CSV
          </Button>

          {/* Quick Actions Dropdown */}
          <div className="relative">
            <Button variant="outline" size="sm" className="flex items-center gap-1">
              <span>เพิ่มเติม</span>
              <ChevronDown className="h-4 w-4" />
            </Button>
            {/* Dropdown menu would go here */}
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      {statistics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted">นักเรียนทั้งหมด</p>
                  <p className="text-2xl font-bold">{statistics.totalStudents}</p>
                </div>
                <Users className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted">ทดสอบแล้ว</p>
                  <p className="text-2xl font-bold">{statistics.testedStudents}</p>
                  <p className="text-xs text-muted">
                    {statistics.testingRate.toFixed(1)}% ของทั้งหมด
                  </p>
                </div>
                <Trophy className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted">BMI เฉลี่ย</p>
                  <p className="text-2xl font-bold">{statistics.avgBMI.toFixed(1)}</p>
                </div>
                <TrendingDown className="h-8 w-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="text-center">
                <p className="text-sm text-muted mb-2">การกระจายผลงาน</p>
                <div className="grid grid-cols-2 gap-1 text-xs">
                  {Object.entries(statistics.performanceDistribution).map(([level, count]) => (
                    <div key={level} className="flex items-center gap-1">
                      <div
                        className={`w-2 h-2 rounded-full ${
                          performanceLevels[level as ApiPerformanceLevel]?.color || "bg-gray-300"
                        }`}
                      />
                      <span>{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Enhanced Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Search className="h-5 w-5" />
            ค้นหาและกรอง
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted" />
              <Input
                id="name-filter"
                placeholder="ค้นหาชื่อนักเรียน..."
                value={nameFilter}
                onChange={(e) => setNameFilter(e.target.value)}
                className="pl-10"
              />
              {nameFilter && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setNameFilter("")}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
            
            <div>
              <Select
                value={performanceFilter}
                onChange={(e) => setPerformanceFilter(e.target.value as ApiPerformanceLevel | "all")}
              >
                <option value="all">ระดับผลงาน: ทั้งหมด</option>
                {Object.entries(performanceLevels).map(([value, config]) => (
                  <option key={value} value={value}>
                    {config.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm text-muted">
                แสดง {filteredStudents.length} จาก {students.length} คน
              </span>
              {(nameFilter || performanceFilter !== "all") && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setNameFilter("");
                    setPerformanceFilter("all");
                  }}
                  className="text-xs"
                >
                  ล้างตัวกรอง
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Student List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>รายชื่อนักเรียน ({filteredStudents.length})</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredStudents.length === 0 ? (
            <div className="text-center py-12">
              <Users className="h-12 w-12 text-muted mx-auto mb-4" />
              <p className="text-muted mb-4">
                {students.length === 0 
                  ? "ยังไม่มีนักเรียนในห้องเรียนนี้" 
                  : "ไม่พบนักเรียนที่ตรงกับเงื่อนไขการค้นหา"
                }
              </p>
              {students.length === 0 && (
                <Button onClick={handleAddStudent} className="mx-auto">
                  เพิ่มนักเรียนคนแรก
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3">
                      <button
                        onClick={() => handleSort("name")}
                        className="flex items-center gap-1 hover:text-blue-600"
                      >
                        ชื่อ-นามสกุล
                        {sortConfig.field === "name" && (
                          sortConfig.direction === "asc" ? (
                            <ArrowUp className="h-4 w-4" />
                          ) : (
                            <ArrowDown className="h-4 w-4" />
                          )
                        )}
                        {sortConfig.field !== "name" && <ArrowUpDown className="h-4 w-4 opacity-50" />}
                      </button>
                    </th>
                    <th className="text-left p-3">
                      <button
                        onClick={() => handleSort("age")}
                        className="flex items-center gap-1 hover:text-blue-600"
                      >
                        อายุ
                        {sortConfig.field === "age" && (
                          sortConfig.direction === "asc" ? (
                            <ArrowUp className="h-4 w-4" />
                          ) : (
                            <ArrowDown className="h-4 w-4" />
                          )
                        )}
                        {sortConfig.field !== "age" && <ArrowUpDown className="h-4 w-4 opacity-50" />}
                      </button>
                    </th>
                    <th className="text-left p-3">เพศ</th>
                    {viewMode === "measurements" ? (
                      <>
                        <th className="text-left p-3">
                          <button
                            onClick={() => handleSort("bmi")}
                            className="flex items-center gap-1 hover:text-blue-600"
                          >
                            BMI ล่าสุด
                            {sortConfig.field === "bmi" && (
                              sortConfig.direction === "asc" ? (
                                <ArrowUp className="h-4 w-4" />
                              ) : (
                                <ArrowDown className="h-4 w-4" />
                              )
                            )}
                            {sortConfig.field !== "bmi" && <ArrowUpDown className="h-4 w-4 opacity-50" />}
                          </button>
                        </th>
                        <th className="text-left p-3">ไขมัน (%)</th>
                        <th className="text-left p-3">มวลกล้ามเนื้อ</th>
                      </>
                    ) : (
                      <>
                        <th className="text-left p-3">
                          <button
                            onClick={() => handleSort("overallScore")}
                            className="flex items-center gap-1 hover:text-blue-600"
                          >
                            คะแนนรวม
                            {sortConfig.field === "overallScore" && (
                              sortConfig.direction === "asc" ? (
                                <ArrowUp className="h-4 w-4" />
                              ) : (
                                <ArrowDown className="h-4 w-4" />
                              )
                            )}
                            {sortConfig.field !== "overallScore" && <ArrowUpDown className="h-4 w-4 opacity-50" />}
                          </button>
                        </th>
                        <th className="text-left p-3">ระดับผลงาน</th>
                        <th className="text-left p-3">
                          <button
                            onClick={() => handleSort("lastTest")}
                            className="flex items-center gap-1 hover:text-blue-600"
                          >
                            ทดสอบล่าสุด
                            {sortConfig.field === "lastTest" && (
                              sortConfig.direction === "asc" ? (
                                <ArrowUp className="h-4 w-4" />
                              ) : (
                                <ArrowDown className="h-4 w-4" />
                              )
                            )}
                            {sortConfig.field !== "lastTest" && <ArrowUpDown className="h-4 w-4 opacity-50" />}
                          </button>
                        </th>
                      </>
                    )}
                    <th className="text-right p-3">การจัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student) => (
                    <tr key={student.id} className="border-b hover:bg-surface/50">
                      <td className="p-3">
                        <div>
                          <p className="font-medium">{student.fullName}</p>
                          {student.email && (
                            <p className="text-sm text-muted">{student.email}</p>
                          )}
                          {student.testResults?.lastTestDate && (
                            <div className="flex items-center gap-1 mt-1">
                              <div className="w-2 h-2 rounded-full bg-green-500"></div>
                              <span className="text-xs text-green-600">มีข้อมูลทดสอบ</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-3">{student.age || "-"}</td>
                      <td className="p-3">
                        {student.gender === "male" ? "ชาย" : "หญิง"}
                      </td>
                      {viewMode === "measurements" ? (
                        <>
                          <td className="p-3">{student.latestBMI ? student.latestBMI.toFixed(1) : "-"}</td>
                          <td className="p-3">{(student.testResults as any)?.bodyFat ?? "-"}</td>
                          <td className="p-3">{(student.testResults as any)?.muscleMass ?? "-"}</td>
                        </>
                      ) : (
                        <>
                          <td className="p-3">{student.testResults?.overallScore || "-"}</td>
                          <td className="p-3">
                            <Badge
                              variant="secondary"
                              className={`${
                                performanceLevels[student.performanceLevel]?.color || "bg-gray-500"
                              } text-white`}
                            >
                              {performanceLevels[student.performanceLevel]?.label || "ไม่ระบุ"}
                            </Badge>
                          </td>
                          <td className="p-3">{student.testResults?.lastTestDate || "-"}</td>
                        </>
                      )}
                      <td className="p-3">
                        <div className="flex gap-2 justify-end">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditStudent(student)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteStudent(student)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>



      {/* Edit Student Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>แก้ไขข้อมูลนักเรียน</DialogTitle>
            <DialogDescription>
              อัปเดตข้อมูลของ {editingStudent?.fullName}
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-name">ชื่อ-นามสกุล *</Label>
              <Input
                id="edit-name"
                value={studentForm.fullName}
                onChange={(e) =>
                  setStudentForm((prev) => ({ ...prev, fullName: e.target.value }))
                }
                placeholder="กรอกชื่อ-นามสกุล"
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="edit-email">อีเมล *</Label>
              <Input
                id="edit-email"
                type="email"
                value={studentForm.email}
                onChange={(e) =>
                  setStudentForm((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="student@example.com"
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="edit-gender">เพศ</Label>
              <Select
                value={studentForm.gender}
                onChange={(e) =>
                  setStudentForm((prev) => ({ ...prev, gender: e.target.value as "male" | "female" }))
                }
              >
                <option value="male">ชาย</option>
                <option value="female">หญิง</option>
              </Select>
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="edit-birthdate">วันเกิด</Label>
              <Input
                id="edit-birthdate"
                type="date"
                value={studentForm.birthdate}
                onChange={(e) =>
                  setStudentForm((prev) => ({ ...prev, birthdate: e.target.value }))
                }
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              ยกเลิก
            </Button>
            <Button onClick={submitEditStudent}>
              บันทึกการแก้ไข
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Student Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ยืนยันการลบนักเรียน</DialogTitle>
            <DialogDescription>
              คุณต้องการลบ <strong>{deletingStudent?.fullName}</strong> ออกจากห้องเรียนใช่หรือไม่?
              <br />
              <span className="text-red-600">การดำเนินการนี้ไม่สามารถยกเลิกได้</span>
            </DialogDescription>
          </DialogHeader>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              ยกเลิก
            </Button>
            <Button variant="destructive" onClick={submitDeleteStudent}>
              ลบนักเรียน
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Student Dialog - New standardized component */}
      <AddStudentDialog
        isOpen={showAddDialog}
        onClose={() => setShowAddDialog(false)}
        classId={classId}
        className={className}
        onSuccess={fetchStudents}
      />
    </div>
  );
}

// Export enum for use by other components
export enum PerformanceLevel {
  excellent = "excellent",
  good = "good", 
  average = "average",
  needs_improvement = "needs_improvement",
}

// Default export for backwards compatibility
export default ClassDetailView;