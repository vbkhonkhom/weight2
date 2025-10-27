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
} from "lucide-react";
import { useSession } from "@/providers/session-provider";
import { useGlobalLoading } from "@/providers/loading-provider";
import { useToast } from "@/providers/toast-provider";
import { api } from "@/lib/api";
import { downloadRawCsv } from "@/lib/utils";
import type { ClassStudent, PerformanceLevel, TestResult, TestType } from "@/lib/types";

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
type SortDirection = "asc" | "desc";
type FilterLevel = PerformanceLevel | "all";

type ClassStats = {
  averageBMI: number;
  averageBodyFat: number;
  averageMuscleMass: number;
  averageOverallScore: number;
  averageAge: number;
  totalTests: number;
  bestPerformer: ClassStudent | null;
  worstPerformer: ClassStudent | null;
};

/* ---------- เมทาดาต้า badge ระดับผลงาน ---------- */
const performanceMeta: Record<
  PerformanceLevel,
  { label: string; className: string }
> = {
  excellent: { label: "ยอดเยี่ยม", className: "bg-green-100 text-green-800" },
  good: { label: "ดี", className: "bg-blue-100 text-blue-800" },
  average: { label: "ปานกลาง", className: "bg-yellow-100 text-yellow-800" },
  needs_improvement: {
    label: "ต้องพัฒนา",
    className: "bg-red-100 text-red-800",
  },
};

/* ---------- หัวตารางแบบกดเรียงได้ (แก้ไอคอนเบียด, รองรับ aria-sort) ---------- */
function SortableHeader(props: {
  label: string;
  field: SortField;
  sortField: SortField;
  sortDirection: SortDirection;
  onSort: (f: SortField) => void;
  align?: "left" | "right";
}) {
  const { label, field, sortField, sortDirection, onSort, align = "left" } =
    props;
  const active = sortField === field;
  const ariaSort: "ascending" | "descending" | "none" = active
    ? sortDirection === "asc"
      ? "ascending"
      : "descending"
    : "none";
  const Icon = !active ? ArrowUpDown : sortDirection === "asc" ? ArrowUp : ArrowDown;

  return (
    <button
      type="button"
      aria-sort={ariaSort}
      onClick={() => onSort(field)}
      className={`inline-flex items-center gap-1 whitespace-nowrap font-medium text-foreground hover:text-primary ${
        align === "right" ? "justify-end w-full" : ""
      }`}
    >
      <span className="tracking-normal">{label}</span>
      <Icon className="h-4 w-4 shrink-0" aria-hidden />
    </button>
  );
}

export function ClassDetailView({
  classId,
  className,
  classCode,
  onBack,
  onImportStudents,
}: ClassDetailViewProps) {
  const { session } = useSession();
  const { showLoading, hideLoading } = useGlobalLoading();
  const toast = useToast();
  const [students, setStudents] = useState<ClassStudent[]>([]);
  const [loading, setLoading] = useState(true);

  // ตัวกรอง/การเรียง
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [filterLevel, setFilterLevel] = useState<FilterLevel>("all");
  const [ageRange, setAgeRange] = useState<{ min: string; max: string }>({
    min: "",
    max: "",
  });
  const [showTopPerformers, setShowTopPerformers] = useState(false);

  // Dialog states
  const [editStudentDialog, setEditStudentDialog] = useState<{ open: boolean; student: ClassStudent | null }>({ open: false, student: null });
  const [deleteStudentDialog, setDeleteStudentDialog] = useState<{ open: boolean; student: ClassStudent | null }>({ open: false, student: null });
  const [addStudentDialog, setAddStudentDialog] = useState(false);
  const [helpDialogOpen, setHelpDialogOpen] = useState(false);
  const [changeRoleDialog, setChangeRoleDialog] = useState<{ open: boolean; student: ClassStudent | null }>({ open: false, student: null });
  
  // Form states for edit/add student
  const [studentForm, setStudentForm] = useState({
    fullName: "",
    email: "",
    gender: "male" as "male" | "female",
    birthdate: "",
  });

  /* ---------- โหลดรายชื่อนักเรียน ---------- */
  const loadClassStudents = useCallback(async () => {
    if (!session?.token) {
      setStudents([]);
      toast.error("กรุณาเข้าสู่ระบบเพื่อดูข้อมูลนักเรียน");
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const response = await api.getClassStudents(session.token, classId);
      setStudents(response.students);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "ไม่สามารถโหลดข้อมูลนักเรียนได้";
      toast.error(message);
      setStudents([]);
    } finally {
      setLoading(false);
    }
  }, [session?.token, classId, toast]);

  useEffect(() => {
    void loadClassStudents();
  }, [loadClassStudents]);

  /* ---------- Handle CRUD operations ---------- */
  const handleEditStudent = (student: ClassStudent) => {
    setStudentForm({
      fullName: student.fullName,
      email: student.email,
      gender: student.gender,
      birthdate: "", // ClassStudent doesn't have birthdate, will need to fetch from API
    });
    setEditStudentDialog({ open: true, student });
  };

  const handleDeleteStudent = (student: ClassStudent) => {
    setDeleteStudentDialog({ open: true, student });
  };

  const handleAddStudent = () => {
    setStudentForm({
      fullName: "",
      email: "",
      gender: "male",
      birthdate: "",
    });
    setAddStudentDialog(true);
  };

  const handleChangeRole = (student: ClassStudent) => {
    setChangeRoleDialog({ open: true, student });
  };

  const submitChangeRole = async (newRole: "student" | "athlete") => {
    if (!session?.token || !changeRoleDialog.student) return;
    
    try {
      showLoading();
      await api.changeUserRole(session.token, {
        userId: changeRoleDialog.student.id,
        newRole,
      });
      toast.success(`เปลี่ยนโรลเป็น "${newRole === "athlete" ? "นักกีฬา" : "นักเรียน"}" สำเร็จ`);
      setChangeRoleDialog({ open: false, student: null });
      await loadClassStudents();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "ไม่สามารถเปลี่ยนโรลได้");
    } finally {
      hideLoading();
    }
  };

  const submitEditStudent = async () => {
    if (!session?.token || !editStudentDialog.student) return;
    
    try {
      showLoading();
      // TODO: Implement updateStudent API
      // await api.updateStudent(session.token, {
      //   studentId: editStudentDialog.student.id,
      //   ...studentForm,
      // });
      toast.info("ฟังก์ชันแก้ไขนักเรียนกำลังพัฒนา");
      setEditStudentDialog({ open: false, student: null });
      await loadClassStudents();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "ไม่สามารถแก้ไขข้อมูลนักเรียนได้");
    } finally {
      hideLoading();
    }
  };

  const submitDeleteStudent = async () => {
    if (!session?.token || !deleteStudentDialog.student) return;
    
    try {
      showLoading();
      // TODO: Implement deleteStudent API
      // await api.deleteStudent(session.token, deleteStudentDialog.student.id);
      toast.info("ฟังก์ชันลบนักเรียนกำลังพัฒนา");
      setDeleteStudentDialog({ open: false, student: null });
      await loadClassStudents();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "ไม่สามารถลบนักเรียนได้");
    } finally {
      hideLoading();
    }
  };

  const submitAddStudent = async () => {
    if (!session?.token) return;
    
    try {
      showLoading();
      // TODO: Implement addStudent API
      // await api.addStudent(session.token, {
      //   classId,
      //   ...studentForm,
      // });
      toast.info("ฟังก์ชันเพิ่มนักเรียนกำลังพัฒนา");
      setAddStudentDialog(false);
      await loadClassStudents();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "ไม่สามารถเพิ่มนักเรียนได้");
    } finally {
      hideLoading();
    }
  };

  /* ---------- คำนวณสถิติห้อง ---------- */
  const classStats = useMemo<ClassStats>(() => {
    if (students.length === 0) {
      return {
        averageBMI: 0,
        averageBodyFat: 0,
        averageMuscleMass: 0,
        averageOverallScore: 0,
        averageAge: 0,
        totalTests: 0,
        bestPerformer: null,
        worstPerformer: null,
      };
    }

    const studentsWithResults = students.filter((s) => s.testResults);
    if (studentsWithResults.length === 0) {
      return {
        averageBMI: 0,
        averageBodyFat: 0,
        averageMuscleMass: 0,
        averageOverallScore: 0,
        averageAge: Math.round(
          students.reduce((t, c) => t + c.age, 0) / students.length
        ),
        totalTests: 0,
        bestPerformer: null,
        worstPerformer: null,
      };
    }

    const aggregate = studentsWithResults.reduce(
      (acc, s) => {
        const r = s.testResults!;
        acc.bmi += r.bmi;
        acc.bodyFat += r.bodyFat;
        acc.muscleMass += r.muscleMass;
        acc.overall += r.overallScore;
        acc.count += 1;
        return acc;
      },
      { bmi: 0, bodyFat: 0, muscleMass: 0, overall: 0, count: 0 }
    );

    const averageAge = Math.round(
      students.reduce((t, c) => t + c.age, 0) / students.length
    );

    const bestPerformer = studentsWithResults.reduce<ClassStudent | null>(
      (best, cur) => {
        if (!best) return cur;
        const cs = cur.testResults?.overallScore ?? 0;
        const bs = best.testResults?.overallScore ?? 0;
        return cs > bs ? cur : best;
      },
      null
    );

    const worstPerformer = studentsWithResults.reduce<ClassStudent | null>(
      (worst, cur) => {
        if (!worst) return cur;
        const cs = cur.testResults?.overallScore ?? 0;
        const ws = worst.testResults?.overallScore ?? 0;
        return cs < ws ? cur : worst;
      },
      null
    );

    return {
      averageBMI: Math.round((aggregate.bmi / aggregate.count) * 10) / 10,
      averageBodyFat: Math.round((aggregate.bodyFat / aggregate.count) * 10) / 10,
      averageMuscleMass:
        Math.round((aggregate.muscleMass / aggregate.count) * 10) / 10,
      averageOverallScore: Math.round(aggregate.overall / aggregate.count),
      averageAge,
      totalTests: aggregate.count,
      bestPerformer,
      worstPerformer,
    };
  }, [students]);

  /* ---------- รายชื่ออีเมลสำหรับคู่มือการเข้าใช้งาน ---------- */
  const studentEmails = useMemo(
    () => Array.from(new Set(students.map((s) => s.email).filter(Boolean))),
    [students]
  );

  /* ---------- กรอง + เรียงผลลัพธ์ ---------- */
  const filteredAndSortedStudents = useMemo(() => {
    const normalized = searchTerm.trim().toLowerCase();

    const matchesFilters = (s: ClassStudent) => {
      const matchSearch =
        s.fullName.toLowerCase().includes(normalized) ||
        s.email.toLowerCase().includes(normalized);

      const matchLevel = filterLevel === "all" || s.performanceLevel === filterLevel;

      const minAge = ageRange.min ? Number(ageRange.min) : undefined;
      const maxAge = ageRange.max ? Number(ageRange.max) : undefined;
      const matchAge =
        (minAge === undefined || s.age >= minAge) &&
        (maxAge === undefined || s.age <= maxAge);

      return matchSearch && matchLevel && matchAge;
    };

    const filtered = students
      .filter(matchesFilters)
      .filter((s) => {
        if (!showTopPerformers) return true;
        const score = s.testResults?.overallScore ?? 0;
        return s.performanceLevel === "excellent" || score >= 80;
      });

    // ฟังก์ชันดึงค่าเพื่อเรียง + จัดค่าว่างไปท้ายเสมอ
    const getVal = (s: ClassStudent): number | string | null => {
      switch (sortField) {
        case "age":
          return s.age ?? null;
        case "bmi":
          return s.testResults?.bmi ?? null;
        case "bodyFat":
          return s.testResults?.bodyFat ?? null;
        case "muscleMass":
          return s.testResults?.muscleMass ?? null;
        case "overallScore":
          return s.testResults?.overallScore ?? null;
        case "lastTest":
          return s.testResults?.lastTestDate
            ? new Date(s.testResults.lastTestDate).getTime()
            : null;
        case "name":
        default:
          return s.fullName?.toLowerCase() ?? "";
      }
    };

    const sorted = [...filtered].sort((a, b) => {
      const A = getVal(a);
      const B = getVal(b);

      const isEmptyA = A === null || A === undefined || A === "";
      const isEmptyB = B === null || B === undefined || B === "";
      if (isEmptyA !== isEmptyB) return isEmptyA ? 1 : -1; // ค่าว่างไปท้าย

      if (typeof A === "string" && typeof B === "string") {
        const c = A.localeCompare(B, "th"); // เรียงตามภาษาไทย
        return sortDirection === "asc" ? c : -c;
      }

      const c = (Number(A) || 0) - (Number(B) || 0);
      return sortDirection === "asc" ? c : -c;
    });

    return sorted;
  }, [
    students,
    searchTerm,
    filterLevel,
    ageRange.min,
    ageRange.max,
    showTopPerformers,
    sortField,
    sortDirection,
  ]);

  /* ---------- เปลี่ยนทิศ/ฟิลด์การเรียง ---------- */
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  /* ---------- Badge ระดับผลงาน ---------- */
  const getPerformanceBadge = (level: PerformanceLevel) => {
    const meta = performanceMeta[level];
    const Icon = level === "needs_improvement" ? TrendingDown : Trophy;
    return (
      <Badge className={`${meta.className} gap-1`}>
        <Icon className="h-3 w-3" />
        {meta.label}
      </Badge>
    );
  };

  /* ---------- ส่งออก CSV (ตามตัวกรอง/การเรียงปัจจุบัน) ---------- */
  const exportData = useCallback(async () => {
    if (!session?.token) {
      toast.error("กรุณาเข้าสู่ระบบเพื่อส่งออกข้อมูล");
      return;
    }

    const formatNumber = (value?: number | null) =>
      typeof value === "number" && Number.isFinite(value) ? value.toFixed(1) : "-";

    const genderTh = (gender?: string | null) =>
      gender === "male" ? "ชาย" : gender === "female" ? "หญิง" : "";

    const formatThaiDate = (value?: string | null) => {
      if (!value) return "-";
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) {
        return value;
      }
      try {
        return date.toLocaleDateString("th-TH", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        });
      } catch {
        return date.toISOString().split("T")[0];
      }
    };

    const calcAge = (birth?: string | null) => {
      if (!birth) return undefined;
      const bd = new Date(String(birth));
      if (Number.isNaN(bd.getTime())) return undefined;
      const now = new Date();
      let age = now.getFullYear() - bd.getFullYear();
      const monthDiff = now.getMonth() - bd.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < bd.getDate())) {
        age -= 1;
      }
      return age;
    };

    const getNumeric = (res?: TestResult) => {
      if (!res) return undefined;
      const raw = typeof res.derivedValue === "number" ? res.derivedValue : res.value;
      return Number.isFinite(raw) ? Number(raw) : undefined;
    };

    const getEval = (res?: TestResult) => res?.evaluation ?? "";

    const scoreEval = (evaluation: string) => {
      if (!evaluation) return 0;
      if (/(ดีมาก|excellent)/i.test(evaluation)) return 4;
      if (/(ดี|good)/i.test(evaluation)) return 3;
      if (/(ปานกลาง|average)/i.test(evaluation)) return 2;
      if (/(ต้องพัฒนา|needs)/i.test(evaluation)) return 1;
      return 0;
    };

    const measurementValue = (value: unknown) => {
      if (value === null || value === undefined) return "";
      return String(value);
    };

    try {
      showLoading("กำลังสร้างไฟล์ CSV...");

      const token = session.token;
      const dashboard = await api.getInstructorDashboard(token, classId);
      const rosterAll = dashboard.roster ?? [];
      const rosterMap = new Map(
        rosterAll.map((entry) => [entry.id, entry]),
      );

      const METRIC_MAP: Record<string, TestType> = {
        "Muscular Strength": "hand_grip",
        "Muscular Endurance": "chair_stand",
        Flexibility: "sit_and_reach",
        "Cardio - Respiatory Endurance": "step_up",
      };

      const averages: Record<string, number | undefined> = {};
      Object.entries(METRIC_MAP).forEach(([label, test]) => {
        const values = rosterAll
          .map((student) => getNumeric(student.latestResults?.[test]))
          .filter((value): value is number => typeof value === "number");
        averages[label] = values.length
          ? Math.round(
              (values.reduce((total, current) => total + current, 0) / values.length) * 10,
            ) / 10
          : undefined;
      });

      const bodyFatValues = rosterAll
        .map((student) => getNumeric(student.latestResults?.bmi))
        .filter((value): value is number => typeof value === "number");
      const avgBodyFat = bodyFatValues.length
        ? Math.round(
            (bodyFatValues.reduce((total, current) => total + current, 0) / bodyFatValues.length) *
              10,
          ) / 10
        : undefined;

      const ages = rosterAll
        .map((student) => calcAge(student.birthdate))
        .filter((age): age is number => typeof age === "number" && Number.isFinite(age));
      let avgAge = ages.length
        ? Math.round((ages.reduce((sum, age) => sum + age, 0) / ages.length) * 10) / 10
        : undefined;
      if ((avgAge === undefined || Number.isNaN(avgAge)) && students.length) {
        const ageSum = students.reduce((sum, student) => sum + (student.age ?? 0), 0);
        avgAge =
          students.length > 0
            ? Math.round(((ageSum / students.length) || 0) * 10) / 10
            : undefined;
      }

      const rank = rosterAll.map((student) => {
        const tests = Object.values(student.latestResults ?? {}) as TestResult[];
        const sum = tests.reduce(
          (total, result) => total + scoreEval(result?.evaluation ?? ""),
          0,
        );
        return { id: student.id, name: student.fullName, sum };
      });
      const best =
        rank.length > 0
          ? rank.slice().sort((a, b) => b.sum - a.sum)[0]?.name ?? "-"
          : classStats.bestPerformer?.fullName ?? "-";
      const worst =
        rank.length > 0
          ? rank.slice().sort((a, b) => a.sum - b.sum)[0]?.name ?? "-"
          : classStats.worstPerformer?.fullName ?? "-";

      const lines: string[][] = [];
      lines.push([`=== สรุปสถิติกลุ่มเรียน ${className} ===`]);
      lines.push([]);
      lines.push(["ข้อมูลเฉลี่ย", "ค่า"]);
      lines.push(["Muscular Strength", formatNumber(averages["Muscular Strength"])]);
      lines.push(["Muscular Endurance", formatNumber(averages["Muscular Endurance"])]);
      lines.push(["Flexibility", formatNumber(averages["Flexibility"])]);
      lines.push(["%Fat", formatNumber(avgBodyFat)]);
      lines.push([
        "Cardio - Respiatory Endurance",
        formatNumber(averages["Cardio - Respiatory Endurance"]),
      ]);
      lines.push([
        "อายุเฉลี่ย",
        typeof avgAge === "number" && Number.isFinite(avgAge)
          ? Math.round(avgAge).toString()
          : "-",
      ]);
      lines.push(["จำนวนนักเรียนทั้งหมด", String(students.length)]);
      lines.push(["นักเรียนที่มีผลงานโดดเด่น", best]);
      lines.push(["นักเรียนที่ต้องดูแลเพิ่มเติม", worst]);
      lines.push([]);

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

      const measurementList = await Promise.all(
        filteredAndSortedStudents.map(async (student) => {
          try {
            const measurement = await api.getUserBodyMeasurements(token, student.id);
            const before = measurement.before?.recordedAt
              ? new Date(measurement.before.recordedAt)
              : null;
            const after = measurement.after?.recordedAt
              ? new Date(measurement.after.recordedAt)
              : null;
            let latest: typeof measurement.before | null = null;
            let phase: "before" | "after" | "" = "";
            if (before && after) {
              if (after.getTime() >= before.getTime()) {
                latest = measurement.after;
                phase = "after";
              } else {
                latest = measurement.before;
                phase = "before";
              }
            } else if (after) {
              latest = measurement.after;
              phase = "after";
            } else if (before) {
              latest = measurement.before;
              phase = "before";
            }
            return { userId: student.id, latest, phase };
          } catch {
            return { userId: student.id, latest: null, phase: "" as const };
          }
        }),
      );
      const measurementMap = new Map(
        measurementList.map((item) => [item.userId, item]),
      );

      filteredAndSortedStudents.forEach((student) => {
        const rosterEntry = rosterMap.get(student.id);
        const latestResults = rosterEntry?.latestResults ?? {};
        const strength = latestResults?.hand_grip;
        const endurance = latestResults?.chair_stand;
        const flexibility = latestResults?.sit_and_reach;
        const cardio = latestResults?.step_up;
        const bmiResult = latestResults?.bmi;

        const bodyFatNumber = (() => {
          const bmi = getNumeric(bmiResult);
          if (typeof bmi === "number") return bmi;
          const fallback = student.testResults?.bodyFat;
          return typeof fallback === "number" ? fallback : undefined;
        })();

        const latestDate = (() => {
          const results = Object.values(latestResults ?? {}) as TestResult[];
          const newest = results
            .map((result) => new Date(result.recordedAt))
            .filter((date) => !Number.isNaN(date.getTime()))
            .sort((a, b) => b.getTime() - a.getTime())[0];
          if (newest) {
            return formatThaiDate(newest.toISOString());
          }
          return formatThaiDate(student.testResults?.lastTestDate ?? null);
        })();

        const measurementEntry = measurementMap.get(student.id);
        const mv = measurementEntry?.latest ?? null;

        const performanceLabel = performanceMeta[student.performanceLevel]?.label ?? "-";

        const row = [
          student.fullName,
          student.email,
          String(student.age ?? ""),
          genderTh(rosterEntry?.gender ?? student.gender),
          formatNumber(getNumeric(strength)),
          getEval(strength),
          formatNumber(getNumeric(endurance)),
          getEval(endurance),
          formatNumber(getNumeric(flexibility)),
          getEval(flexibility),
          formatNumber(bodyFatNumber),
          "",
          formatNumber(getNumeric(cardio)),
          getEval(cardio),
          measurementValue(mv?.weight),
          measurementValue(mv?.height),
          measurementValue(mv?.pulse),
          measurementValue(mv?.neck),
          measurementValue(mv?.shoulderRight),
          measurementValue(mv?.shoulderLeft),
          measurementValue(mv?.upperArmRight),
          measurementValue(mv?.upperArmLeft),
          measurementValue(mv?.wristRight),
          measurementValue(mv?.wristLeft),
          measurementValue(mv?.chest),
          measurementValue(mv?.abdomen),
          measurementValue(mv?.waist),
          measurementValue(mv?.hip),
          measurementValue(mv?.thighRight),
          measurementValue(mv?.thighLeft),
          measurementValue(mv?.calfRight),
          measurementValue(mv?.calfLeft),
          measurementValue(mv?.ankleRight),
          measurementValue(mv?.ankleLeft),
          performanceLabel,
          latestDate,
        ];
        lines.push(row);
      });

      downloadRawCsv(lines, `รายงานนักเรียน_${className}.csv`);
    } catch (error) {
      console.error("Failed to export CSV", error);
      toast.error("ไม่สามารถส่งออกข้อมูลได้ กรุณาลองใหม่");
    } finally {
      hideLoading();
    }
  }, [
    session?.token,
    toast,
    showLoading,
    hideLoading,
    classId,
    className,
    filteredAndSortedStudents,
    students,
    classStats,
  ]);

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center text-subtle">กำลังโหลดข้อมูลนักเรียน...</div>
      </div>
    );
  }

  /* ---------- UI ---------- */
  return (
    <div className="space-y-6 p-6">
      {/* ส่วนหัวหน้าเพจ */}
      <div className="flex items-center justify-between">
        <div>
          <Button variant="ghost" onClick={onBack} className="mb-2">
            ← กลับ
          </Button>
          <h1 className="text-3xl font-bold text-primary">{className}</h1>
          <p className="text-subtle">จำนวนนักเรียน: {students.length} คน</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setHelpDialogOpen(true)}>
            <HelpCircle className="mr-2 h-4 w-4" />
            คู่มือ
          </Button>
          <Button onClick={handleAddStudent} variant="secondary">
            <UserPlus className="mr-2 h-4 w-4" />
            เพิ่มนักเรียน
          </Button>
          {onImportStudents && (
            <Button onClick={() => onImportStudents(classId)}>
              <Upload className="mr-2 h-4 w-4" />
              นำเข้ารายชื่อ
            </Button>
          )}
          <Button variant="secondary" onClick={() => void exportData()}>
            <Download className="mr-2 h-4 w-4" />
            ส่งออก CSV
          </Button>
        </div>
      </div>

      {/* คู่มือเข้าหน้าแดชบอร์ดนักเรียน */}
      <StudentAccessGuide
        classDisplayName={className}
        classCode={classCode}
        studentEmails={studentEmails}
      />

      {/* การ์ดสรุปภาพรวม */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">ภาพรวมผลการทดสอบ</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-border bg-surface p-4">
              <p className="text-sm text-muted">BMI เฉลี่ย</p>
              <p className="text-2xl font-semibold text-primary">
                {classStats.averageBMI.toFixed(1)}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-surface p-4">
              <p className="text-sm text-muted">คะแนนรวมเฉลี่ย</p>
              <p className="text-2xl font-semibold text-primary">
                {classStats.averageOverallScore}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-surface p-4">
              <p className="text-sm text-muted">กล้ามเนื้อเฉลี่ย (kg)</p>
              <p className="text-2xl font-semibold text-primary">
                {classStats.averageMuscleMass.toFixed(1)}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-surface p-4">
              <p className="text-sm text-muted">นักเรียนที่มีผลทดสอบ</p>
              <p className="text-2xl font-semibold text-primary">
                {classStats.totalTests} คน
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ตัวกรองข้อมูล */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">ตัวกรองข้อมูล</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-4">
          <Input
            placeholder="ค้นหาชื่อนักเรียนหรืออีเมล"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <Select
            value={filterLevel}
            onChange={(e) => setFilterLevel(e.target.value as FilterLevel)}
          >
            <option value="all">ทุกระดับผลงาน</option>
            <option value="excellent">ยอดเยี่ยม</option>
            <option value="good">ดี</option>
            <option value="average">ปานกลาง</option>
            <option value="needs_improvement">ต้องพัฒนา</option>
          </Select>
          <div className="flex items-center gap-2">
            <Input
              placeholder="อายุต่ำสุด"
              type="number"
              value={ageRange.min}
              onChange={(e) =>
                setAgeRange((prev) => ({ ...prev, min: e.target.value }))
              }
            />
            <Input
              placeholder="อายุสูงสุด"
              type="number"
              value={ageRange.max}
              onChange={(e) =>
                setAgeRange((prev) => ({ ...prev, max: e.target.value }))
              }
            />
          </div>
          <Button
            variant={showTopPerformers ? "primary" : "secondary"}
            onClick={() => setShowTopPerformers((prev) => !prev)}
          >
            {showTopPerformers ? "แสดงทุกคน" : "เฉพาะผู้มีผลงานเด่น"}
          </Button>
        </CardContent>
      </Card>

      {/* ตารางรายชื่อนักเรียน */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">รายชื่อนักเรียน</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {filteredAndSortedStudents.length === 0 ? (
            <div className="py-12 text-center text-muted">
              ยังไม่มีข้อมูลนักเรียนที่ตรงกับเงื่อนไข
            </div>
          ) : (
            <table className="min-w-full divide-y divide-border text-sm">
              <thead className="bg-surface text-sm sticky top-0">
                <tr>
                  <th scope="col" className="px-4 py-3 text-left">
                    <SortableHeader
                      label="ชื่อ-สกุล"
                      field="name"
                      sortField={sortField}
                      sortDirection={sortDirection}
                      onSort={handleSort}
                    />
                  </th>
                  <th scope="col" className="px-4 py-3 text-left">อีเมล</th>
                  <th scope="col" className="px-4 py-3 text-right">
                    <SortableHeader
                      label="อายุ"
                      field="age"
                      sortField={sortField}
                      sortDirection={sortDirection}
                      onSort={handleSort}
                      align="right"
                    />
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    <SortableHeader
                      label="BMI"
                      field="bmi"
                      sortField={sortField}
                      sortDirection={sortDirection}
                      onSort={handleSort}
                      align="right"
                    />
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    <SortableHeader
                      label="ไขมัน (%)"
                      field="bodyFat"
                      sortField={sortField}
                      sortDirection={sortDirection}
                      onSort={handleSort}
                      align="right"
                    />
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    <SortableHeader
                      label="กล้ามเนื้อ (kg)"
                      field="muscleMass"
                      sortField={sortField}
                      sortDirection={sortDirection}
                      onSort={handleSort}
                      align="right"
                    />
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    <SortableHeader
                      label="คะแนนรวม"
                      field="overallScore"
                      sortField={sortField}
                      sortDirection={sortDirection}
                      onSort={handleSort}
                      align="right"
                    />
                  </th>
                  <th scope="col" className="px-4 py-3 text-left">
                    <SortableHeader
                      label="วันที่ทดสอบล่าสุด"
                      field="lastTest"
                      sortField={sortField}
                      sortDirection={sortDirection}
                      onSort={handleSort}
                    />
                  </th>
                  <th scope="col" className="px-4 py-3 text-left">ระดับผลงาน</th>
                  <th scope="col" className="px-4 py-3 text-center w-32">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredAndSortedStudents.map((s) => {
                  const r = s.testResults;
                  const numStyle = { fontVariantNumeric: "tabular-nums" as const }; // ตัวเลขช่องเท่ากัน
                  const date = r?.lastTestDate
                    ? new Date(r.lastTestDate).toLocaleDateString("th-TH", {
                        year: "numeric",
                        month: "2-digit",
                        day: "2-digit",
                      })
                    : "–";
                  return (
                    <tr key={s.id} className="align-middle">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 min-w-[14rem]">
                          <Users className="h-4 w-4 text-muted shrink-0" />
                          <span className="truncate">{s.fullName}</span>
                          {s.role === "athlete" && (
                            <Badge className="bg-amber-100 text-amber-800 border-amber-200 shrink-0">
                              <Trophy className="h-3 w-3 mr-1" />
                              นักกีฬา
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted">{s.email}</td>
                      <td className="px-4 py-3 text-right" style={numStyle}>
                        {s.age}
                      </td>
                      <td className="px-4 py-3 text-right" style={numStyle}>
                        {r?.bmi ? r.bmi.toFixed(1) : "–"}
                      </td>
                      <td className="px-4 py-3 text-right" style={numStyle}>
                        {typeof r?.bodyFat === "number" ? r.bodyFat.toFixed(1) : "–"}
                      </td>
                      <td className="px-4 py-3 text-right" style={numStyle}>
                        {typeof r?.muscleMass === "number" ? r.muscleMass.toFixed(1) : "–"}
                      </td>
                      <td className="px-4 py-3 text-right" style={numStyle}>
                        {typeof r?.overallScore === "number" ? r.overallScore : "–"}
                      </td>
                      <td className="px-4 py-3">{date}</td>
                      <td className="px-4 py-3">
                        {getPerformanceBadge(s.performanceLevel)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleChangeRole(s)}
                            title={s.role === "athlete" ? "เปลี่ยนเป็นนักเรียน" : "เปลี่ยนเป็นนักกีฬา"}
                            className={s.role === "athlete" ? "text-amber-600 hover:text-amber-700 hover:bg-amber-50" : ""}
                          >
                            <Trophy className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEditStudent(s)}
                            title="แก้ไขข้อมูล"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteStudent(s)}
                            title="ลบนักเรียน"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {/* Edit Student Dialog */}
      <Dialog open={editStudentDialog.open} onOpenChange={(open) => !open && setEditStudentDialog({ open: false, student: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>แก้ไขข้อมูลนักเรียน</DialogTitle>
            <DialogDescription>แก้ไขข้อมูลนักเรียน {editStudentDialog.student?.fullName}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-fullName">ชื่อ-นามสกุล</Label>
              <Input
                id="edit-fullName"
                value={studentForm.fullName}
                onChange={(e) => setStudentForm({ ...studentForm, fullName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-email">อีเมล</Label>
              <Input
                id="edit-email"
                type="email"
                value={studentForm.email}
                onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-gender">เพศ</Label>
              <Select
                id="edit-gender"
                value={studentForm.gender}
                onChange={(e) => setStudentForm({ ...studentForm, gender: e.target.value as "male" | "female" })}
              >
                <option value="male">ชาย</option>
                <option value="female">หญิง</option>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditStudentDialog({ open: false, student: null })}>
              ยกเลิก
            </Button>
            <Button onClick={submitEditStudent}>
              บันทึก
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Student Dialog */}
      <Dialog open={deleteStudentDialog.open} onOpenChange={(open) => !open && setDeleteStudentDialog({ open: false, student: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ยืนยันการลบนักเรียน</DialogTitle>
            <DialogDescription>
              คุณต้องการลบนักเรียน <strong>{deleteStudentDialog.student?.fullName}</strong> ใช่หรือไม่?
              <br />
              <span className="text-red-600">การกระทำนี้ไม่สามารถยกเลิกได้</span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteStudentDialog({ open: false, student: null })}>
              ยกเลิก
            </Button>
            <Button variant="destructive" onClick={submitDeleteStudent}>
              ลบนักเรียน
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change Role Dialog */}
      <Dialog open={changeRoleDialog.open} onOpenChange={(open) => !open && setChangeRoleDialog({ open: false, student: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>เปลี่ยนโรลนักศึกษา</DialogTitle>
            <DialogDescription>
              เลือกโรลสำหรับ <strong>{changeRoleDialog.student?.fullName}</strong>
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground mb-4">
              โรลปัจจุบัน: <strong>{changeRoleDialog.student?.role === "athlete" ? "นักกีฬา" : "นักเรียน"}</strong>
            </p>
            <div className="space-y-2">
              <div className="p-4 border rounded-lg bg-muted/50">
                <div className="flex items-center gap-2 mb-2">
                  <Users className="h-4 w-4" />
                  <strong>นักเรียนทั่วไป</strong>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  ใช้เกณฑ์มาตรฐานสำหรับนักเรียนทั่วไป
                </p>
                <Button
                  className="w-full"
                  variant={changeRoleDialog.student?.role !== "athlete" ? "secondary" : "primary"}
                  disabled={changeRoleDialog.student?.role !== "athlete"}
                  onClick={() => submitChangeRole("student")}
                >
                  {changeRoleDialog.student?.role !== "athlete" ? "โรลปัจจุบัน" : "เปลี่ยนเป็นนักเรียน"}
                </Button>
              </div>
              <div className="p-4 border rounded-lg bg-amber-50/50 border-amber-200">
                <div className="flex items-center gap-2 mb-2">
                  <Trophy className="h-4 w-4 text-amber-600" />
                  <strong className="text-amber-900">นักกีฬา</strong>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  ใช้เกณฑ์มาตรฐานที่เข้มงวดกว่าสำหรับนักกีฬา
                </p>
                <Button
                  className="w-full bg-amber-600 hover:bg-amber-700 text-white"
                  variant={changeRoleDialog.student?.role === "athlete" ? "secondary" : "primary"}
                  disabled={changeRoleDialog.student?.role === "athlete"}
                  onClick={() => submitChangeRole("athlete")}
                >
                  {changeRoleDialog.student?.role === "athlete" ? "โรลปัจจุบัน" : "เปลี่ยนเป็นนักกีฬา"}
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setChangeRoleDialog({ open: false, student: null })}>
              ปิด
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Student Dialog */}
      <Dialog open={addStudentDialog} onOpenChange={setAddStudentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>เพิ่มนักเรียนใหม่</DialogTitle>
            <DialogDescription>เพิ่มนักเรียนเข้าห้อง {className}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="add-fullName">ชื่อ-นามสกุล</Label>
              <Input
                id="add-fullName"
                value={studentForm.fullName}
                onChange={(e) => setStudentForm({ ...studentForm, fullName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-email">อีเมล</Label>
              <Input
                id="add-email"
                type="email"
                value={studentForm.email}
                onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-gender">เพศ</Label>
              <Select
                id="add-gender"
                value={studentForm.gender}
                onChange={(e) => setStudentForm({ ...studentForm, gender: e.target.value as "male" | "female" })}
              >
                <option value="male">ชาย</option>
                <option value="female">หญิง</option>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-birthdate">วันเกิด</Label>
              <Input
                id="add-birthdate"
                type="date"
                value={studentForm.birthdate}
                onChange={(e) => setStudentForm({ ...studentForm, birthdate: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAddStudentDialog(false)}>
              ยกเลิก
            </Button>
            <Button onClick={submitAddStudent}>
              เพิ่มนักเรียน
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Help Dialog */}
      <Dialog open={helpDialogOpen} onOpenChange={setHelpDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Info className="h-5 w-5 text-blue-500" />
              คู่มือการจัดการนักเรียน
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6 text-sm">
            <div className="space-y-3">
              <h3 className="font-semibold text-base">👥 การจัดการนักเรียน</h3>
              <div className="space-y-3 pl-4">
                <div className="space-y-1">
                  <p className="font-medium text-blue-600">1. เพิ่มนักเรียน:</p>
                  <ul className="list-disc pl-6 space-y-1 text-muted">
                    <li>กดปุ่ม <strong>"เพิ่มนักเรียน"</strong> ด้านบน</li>
                    <li>กรอกข้อมูล: ชื่อ-นามสกุล, อีเมล, เพศ, วันเกิด</li>
                    <li>ระบบจะสร้างรหัสผ่านชั่วคราว: <code className="bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">student123</code></li>
                    <li>นักเรียนใช้อีเมลและรหัสผ่านนี้เข้าสู่ระบบครั้งแรก</li>
                  </ul>
                </div>
                <div className="space-y-1">
                  <p className="font-medium text-blue-600">2. แก้ไขข้อมูลนักเรียน:</p>
                  <ul className="list-disc pl-6 space-y-1 text-muted">
                    <li>กดไอคอน <strong>✏️ (Pencil)</strong> ในคอลัมน์ "จัดการ"</li>
                    <li>แก้ไขข้อมูลที่ต้องการในฟอร์ม</li>
                    <li>กดปุ่ม <strong>"บันทึก"</strong> เพื่อยืนยัน</li>
                  </ul>
                </div>
                <div className="space-y-1">
                  <p className="font-medium text-blue-600">3. ลบนักเรียน:</p>
                  <ul className="list-disc pl-6 space-y-1 text-muted">
                    <li>กดไอคอน <strong>🗑️ (Trash)</strong> ในคอลัมน์ "จัดการ"</li>
                    <li>ยืนยันการลบในหน้าต่างที่เด้งขึ้น</li>
                    <li>ข้อมูลนักเรียนจะถูกลบถาวร (ไม่สามารถกู้คืนได้)</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-base">📥 นำเข้ารายชื่อ (Import CSV)</h3>
              <div className="space-y-2 pl-4">
                <p><strong>ขั้นตอน:</strong></p>
                <ol className="list-decimal pl-6 space-y-1 text-muted">
                  <li>กดปุ่ม <strong>"นำเข้ารายชื่อ"</strong></li>
                  <li>เตรียมไฟล์ CSV ที่มีคอลัมน์: <code className="bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">fullName, email, gender, birthdate</code></li>
                  <li>ตัวอย่างข้อมูล:</li>
                </ol>
                <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded font-mono text-xs overflow-x-auto">
                  <pre>fullName,email,gender,birthdate
สมชาย ใจดี,somchai@mail.com,male,2005-01-15
สมหญิง รักดี,somying@mail.com,female,2004-08-22</pre>
                </div>
                <p className="text-amber-600 dark:text-amber-400 mt-2">
                  ⚠️ <strong>หมายเหตุ:</strong> gender ใช้ <code>male</code> หรือ <code>female</code> เท่านั้น
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-base">📤 ส่งออกข้อมูล (Export CSV)</h3>
              <div className="space-y-2 pl-4">
                <p>กดปุ่ม <strong>"ส่งออก CSV"</strong> เพื่อ:</p>
                <ul className="list-disc pl-6 space-y-1 text-muted">
                  <li>ดาวน์โหลดรายชื่อนักเรียนทั้งหมด</li>
                  <li>รวมข้อมูล: ชื่อ, อีเมล, อายุ, BMI, เปอร์เซ็นต์ไขมัน, มวลกล้ามเนื้อ</li>
                  <li>เหมาะสำหรับนำไปวิเคราะห์ต่อใน Excel/Google Sheets</li>
                </ul>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-base">🔍 การค้นหาและกรอง</h3>
              <div className="space-y-3 pl-4">
                <div className="space-y-1">
                  <p className="font-medium">ค้นหา:</p>
                  <p className="text-muted pl-4">พิมพ์ชื่อหรืออีเมลในช่องค้นหา</p>
                </div>
                <div className="space-y-1">
                  <p className="font-medium">กรองตามระดับผลงาน:</p>
                  <ul className="list-disc pl-6 space-y-1 text-muted">
                    <li><span className="text-green-600">●</span> ยอดเยี่ยม</li>
                    <li><span className="text-blue-600">●</span> ดี</li>
                    <li><span className="text-yellow-600">●</span> ปานกลาง</li>
                    <li><span className="text-red-600">●</span> ต้องพัฒนา</li>
                  </ul>
                </div>
                <div className="space-y-1">
                  <p className="font-medium">กรองตามช่วงอายุ:</p>
                  <p className="text-muted pl-4">ใส่อายุต่ำสุดและสูงสุด (เช่น 18-25)</p>
                </div>
                <div className="space-y-1">
                  <p className="font-medium">เรียงลำดับ:</p>
                  <p className="text-muted pl-4">กดที่หัวตาราง (ชื่อ, อายุ, BMI, คะแนนรวม) เพื่อเรียง</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-base">📊 ข้อมูลในตาราง</h3>
              <div className="grid grid-cols-2 gap-3 pl-4">
                <div className="space-y-1">
                  <p className="font-medium">BMI:</p>
                  <p className="text-xs text-muted">ดัชนีมวลกาย (kg/m²)</p>
                </div>
                <div className="space-y-1">
                  <p className="font-medium">% ไขมัน:</p>
                  <p className="text-xs text-muted">เปอร์เซ็นต์ไขมันในร่างกาย</p>
                </div>
                <div className="space-y-1">
                  <p className="font-medium">มวลกล้ามเนื้อ:</p>
                  <p className="text-xs text-muted">น้ำหนักกล้ามเนื้อ (kg)</p>
                </div>
                <div className="space-y-1">
                  <p className="font-medium">คะแนนรวม:</p>
                  <p className="text-xs text-muted">คะแนนสมรรถภาพโดยรวม (0-100)</p>
                </div>
                <div className="space-y-1">
                  <p className="font-medium">ทดสอบล่าสุด:</p>
                  <p className="text-xs text-muted">วันที่ทดสอบครั้งล่าสุด</p>
                </div>
                <div className="space-y-1">
                  <p className="font-medium">ระดับผลงาน:</p>
                  <p className="text-xs text-muted">ประเมินจากคะแนนรวม</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-base">🏆 การ์ดสรุปภาพรวม</h3>
              <div className="space-y-2 pl-4">
                <p><strong>• ค่าเฉลี่ย BMI:</strong> ค่าเฉลี่ยของนักเรียนทั้งห้อง</p>
                <p><strong>• ค่าเฉลี่ย % ไขมัน:</strong> เปอร์เซ็นต์ไขมันเฉลี่ย</p>
                <p><strong>• มวลกล้ามเนื้อเฉลี่ย:</strong> น้ำหนักกล้ามเนื้อเฉลี่ย</p>
                <p><strong>• คะแนนรวมเฉลี่ย:</strong> คะแนนสมรรถภาพเฉลี่ย</p>
                <p><strong>• นักเรียนที่ดีที่สุด:</strong> คะแนนรวมสูงสุด (พร้อมคะแนน)</p>
                <p><strong>• นักเรียนที่ต้องพัฒนา:</strong> คะแนนรวมต่ำสุด</p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-base">👁️ ดูผลการทดสอบของนักเรียน</h3>
              <div className="space-y-2 pl-4">
                <p>กดที่ <strong>ชื่อนักเรียน</strong> ในตาราง เพื่อ:</p>
                <ul className="list-disc pl-6 space-y-1 text-muted">
                  <li>ดูผลการทดสอบทั้งหมดของนักเรียนคนนั้น</li>
                  <li>ดูประวัติการทดสอบย้อนหลัง</li>
                  <li>เปรียบเทียบผลก่อน-หลัง</li>
                </ul>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-base">🎓 คู่มือเข้าหน้าแดชบอร์ดนักเรียน</h3>
              <div className="space-y-2 pl-4">
                <p>การ์ด <strong>"คู่มือเข้าหน้าแดชบอร์ดนักเรียน"</strong> ด้านบนจะแสดง:</p>
                <ul className="list-disc pl-6 space-y-1 text-muted">
                  <li><strong>ชื่อห้อง</strong> และ <strong>รหัสห้อง</strong> สำหรับแจ้งนักเรียน</li>
                  <li><strong>รายชื่ออีเมล</strong>ทั้งหมด (copy ได้)</li>
                  <li><strong>รหัสผ่านเริ่มต้น:</strong> student123</li>
                  <li>ขั้นตอนการเข้าใช้งานสำหรับนักเรียน</li>
                </ul>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-base">⚠️ ข้อควรระวัง</h3>
              <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-lg space-y-2 text-amber-800 dark:text-amber-300">
                <p>• <strong>การลบนักเรียน</strong> จะลบข้อมูลถาวร รวมถึงผลการทดสอบทั้งหมด</p>
                <p>• <strong>อีเมล</strong> ต้องไม่ซ้ำกันในระบบ</p>
                <p>• <strong>รหัสผ่านเริ่มต้น</strong> (student123) ควรให้นักเรียนเปลี่ยนหลังเข้าใช้ครั้งแรก</p>
                <p>• <strong>ข้อมูล CSV</strong> ต้องมีรูปแบบถูกต้องตามที่กำหนด</p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-base">💡 เคล็ดลับ</h3>
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg space-y-2">
                <p>• ใช้ <strong>ฟิลเตอร์ผลงาน</strong> เพื่อหานักเรียนที่ต้องการความช่วยเหลือพิเศษ</p>
                <p>• <strong>Export CSV</strong> เป็นประจำเพื่อสำรองข้อมูล</p>
                <p>• กด <strong>Top Performers</strong> เพื่อดูนักเรียนที่ยอดเยี่ยมที่สุด 5 คนแรก</p>
                <p>• ใช้ <strong>ช่องค้นหา</strong> สำหรับหานักเรียนเฉพาะคนได้รวดเร็ว</p>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
